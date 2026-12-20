import { useState } from "react";
import { Download, Info, ExternalLink } from "lucide-react";
import meta from "../../generated/metadata.json";
import { entrant } from "../../generated/embedded";
import { decode } from "../game/runtime";
import { Modal } from "./Modal";

export function download(bytes: BlobPart, filename: string, type: string) {
  const url = URL.createObjectURL(new Blob([bytes], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
export function ReleaseInfo() {
  const [open, setOpen] = useState(false);
  const action = () =>
    download(decode(entrant), meta.filename, "application/wasm");
  return (
    <section className="release-info" aria-label="Arena release">
      <div className="release-heading">
        <strong>
          {meta.title}
          {meta.modelPlatform === "official" && " · official"}
        </strong>
        <a href={meta.githubUrl} target="_blank" rel="noreferrer">
          GitHub <ExternalLink />
        </a>
      </div>
      <div>
        Engine {meta.engineVersion} · {meta.runtime}
      </div>
      <div className="download-row">
        <button onClick={action}>
          <Download />
          Download Arena .wasm
        </button>
        <button
          className="icon-button"
          aria-label="Arena upload instructions and file details"
          title="Arena upload instructions and file details"
          onClick={() => setOpen(true)}
        >
          <Info />
        </button>
      </div>
      {open && (
        <Modal title="Play in the Arena" onClose={() => setOpen(false)}>
          <p>
            Open the{" "}
            <a
              href="https://jungle-leaderboard.pages.dev/arena/upload/"
              target="_blank"
              rel="noreferrer"
            >
              Arena Upload page
            </a>
            , choose the downloaded file and wait for every admission stage to
            pass. Select <b>Play in left seat</b> or <b>Play in right seat</b>.
          </p>
          <dl>
            <dt>
              {meta.title} · v{meta.gameVersion}
            </dt>
            <dd>
              Model {meta.model} · Agent {meta.codeAgent}
              {meta.modelPlatform && " · Platform " + meta.modelPlatform}
            </dd>
            <dd>
              Engine {meta.engineVersion} · {meta.runtime}
            </dd>
            <dd>
              <a href={meta.githubUrl} target="_blank" rel="noreferrer">
                {meta.githubUrl}
              </a>
            </dd>
            <dt>{meta.filename}</dt>
            <dd>SHA-256</dd>
            <dd>
              <code>{meta.sha256}</code>
            </dd>
            <dt>{meta.rulesId}</dt>
            <dd>Rules SHA-256</dd>
            <dd>
              <code>{meta.rulesDigest}</code>
            </dd>
          </dl>
          <button className="primary-button" onClick={action}>
            <Download />
            Download Arena .wasm
          </button>
        </Modal>
      )}
    </section>
  );
}
