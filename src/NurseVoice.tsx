import { useAction, useMutation } from "convex/react";
import { useState } from "react";
import { api } from "../convex/_generated/api";

type Props = {
  adminKey: string;
  nurse: { name: string; speaks: "en" | "es" } | null;
  attempt: (label: string, work: () => Promise<unknown>) => Promise<void>;
  busy: boolean;
};

/** Team only. One recording from a real nurse, and Alma can speak with her voice in both languages. */
export function NurseVoice({ adminKey, nurse, attempt, busy }: Props) {
  const uploadUrl = useMutation(api.admin.sampleUploadUrl);
  const clone = useAction(api.admin.cloneNurse);
  const forget = useMutation(api.admin.forgetNurse);
  const [name, setName] = useState("");
  const [speaks, setSpeaks] = useState<"en" | "es">("en");
  const [agreed, setAgreed] = useState(false);
  const [file, setFile] = useState<File | null>(null);

  if (nurse)
    return (
      <p>
        Alma speaks with <b>{nurse.name}</b>'s voice in both languages. Clips made before that keep the old
        voice.{" "}
        <button
          className="ghost small"
          disabled={busy}
          onClick={() => {
            if (
              !confirm(`Stop using ${nurse.name}'s voice? Every clip that used it disappears for patients.`)
            )
              return;
            void attempt("Voice withdrawn", () => forget({ adminKey }));
          }}
        >
          She changed her mind
        </button>{" "}
        <small>Then delete the voice in Hedra's console too: their API can't.</small>
      </p>
    );
  return (
    <fieldset className="nurse-voice">
      <legend>A nurse's own voice</legend>
      <p>
        Alma can speak with the voice of someone patients know, even in a language that person doesn't speak.
        Record one minute, one speaker, a quiet room. We delete the recording when the voice is ready.
      </p>
      <label>
        Her first name
        <input value={name} maxLength={40} onChange={(e) => setName(e.target.value)} />
      </label>
      <label>
        She speaks
        <select value={speaks} onChange={(e) => setSpeaks(e.target.value as "en" | "es")}>
          <option value="en">English</option>
          <option value="es">Spanish</option>
        </select>
      </label>
      <label>
        Recording
        <input type="file" accept="audio/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
      </label>
      <label className="check">
        <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
        This is her own voice. She knows AI will copy it for this demo, and she said yes.
      </label>
      <button
        className="ghost"
        disabled={busy || !name.trim() || !agreed || !file}
        onClick={() =>
          void attempt("Nurse's voice", async () => {
            const sent = await fetch(await uploadUrl({ adminKey }), {
              method: "POST",
              headers: { "Content-Type": file!.type },
              body: file!,
            });
            if (!sent.ok) throw new Error("The recording didn't upload");
            const { storageId } = await sent.json();
            return await clone({ adminKey, sampleId: storageId, nurse: { name, speaks }, agreed: true });
          })
        }
      >
        Make the voice
      </button>
    </fieldset>
  );
}
