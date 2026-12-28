import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, normalize } from "node:path";

const fluxSyncFile = "cluster/flux-system/gotk-sync.yaml";
const k3sDefaultsFile = "nodes/roles/k3s/defaults/main.yaml";

function readDocuments(yaml) {
  return yaml
    .split(/^---\r?$/m)
    .map((text) => ({ text, resource: Bun.YAML.parse(text) }))
    .filter(({ resource }) => resource != null);
}

function fluxPaths(documents) {
  return documents
    .map(({ resource }) => resource)
    .filter(
      (resource) =>
        resource.apiVersion?.startsWith("kustomize.toolkit.fluxcd.io/") &&
        resource.kind === "Kustomization" &&
        resource.spec?.sourceRef?.kind === "GitRepository" &&
        resource.spec.sourceRef.name === "flux-system",
    )
    .map((resource) => normalize(resource.spec.path ?? "."));
}

const { k3s_install_version: k3sVersion } = Bun.YAML.parse(
  readFileSync(k3sDefaultsFile, "utf8"),
);
const kubernetesVersion = /^v?(\d+\.\d+\.\d+)\+k3s\d+$/.exec(k3sVersion)?.[1];
if (!kubernetesVersion) {
  throw new Error(`Expected a pinned K3s version in ${k3sDefaultsFile}`);
}

const paths = new Set(
  fluxPaths(readDocuments(readFileSync(fluxSyncFile, "utf8"))),
);
if (paths.size === 0) {
  throw new Error(`No Flux reconciliation paths found in ${fluxSyncFile}`);
}

const renderDirectory = mkdtempSync(join(tmpdir(), "home-lab-kubeconform-"));
try {
  for (const path of paths) {
    console.log(`Rendering ${path}`);
    const build = Bun.spawnSync(["kustomize", "build", path], {
      stderr: "inherit",
    });
    if (!build.success) {
      throw new Error(`Kustomize build failed for ${path}`);
    }

    const documents = readDocuments(build.stdout.toString());
    for (const target of fluxPaths(documents)) {
      paths.add(target);
    }

    const rendered = documents.filter(({ resource }) => {
      if (resource.kind === "Secret" && resource.sops) {
        console.log(
          `Skipping encrypted Secret ${resource.metadata.name} in ${path}`,
        );
        return false;
      }
      return true;
    });

    if (rendered.length > 0) {
      const output = join(renderDirectory, `${path}.yaml`);
      mkdirSync(dirname(output), { recursive: true });
      writeFileSync(
        output,
        rendered.map(({ text }) => text.trim()).join("\n---\n"),
      );
    }
  }

  console.log(`Validating against Kubernetes ${kubernetesVersion}`);
  const validation = Bun.spawnSync(
    [
      "kubeconform",
      "-kubernetes-version",
      kubernetesVersion,
      "-strict",
      "-ignore-missing-schemas",
      "-summary",
      "-verbose",
      "-output",
      "json",
      ".",
    ],
    { cwd: renderDirectory, stderr: "inherit" },
  );
  const { resources, summary } = JSON.parse(validation.stdout.toString());
  for (const { status, kind, name, version, filename, msg } of resources) {
    if (status !== "statusValid") {
      const description = `${filename}: ${kind} ${name} (${version})`;
      console.log(
        status === "statusSkipped"
          ? `Skipped ${description}: no schema`
          : `${description}: ${msg}`,
      );
    }
  }
  const { valid, invalid, errors, skipped } = summary;
  console.log(
    `Valid: ${valid}, Invalid: ${invalid}, Errors: ${errors}, Skipped: ${skipped}`,
  );

  if (valid === 0 && validation.success) {
    throw new Error("Kubeconform did not validate any resources");
  }
  process.exitCode = validation.exitCode ?? 1;
} finally {
  rmSync(renderDirectory, { recursive: true, force: true });
}
