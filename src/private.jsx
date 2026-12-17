import { useState } from "react";
import { Sheet, Field, Save } from "./ui";
import { get, useApp, change, say } from "./store";
import { lock, unlock } from "./files";
import { fmt } from "./core";
export function Private() {
  const { d, s } = useApp(),
    record = s.journal[d]?.private;
  const [pass, P] = useState(""),
    [note, N] = useState(""),
    [editing, E] = useState(!record),
    [busy, B] = useState(false);
  async function submit(e) {
    e.preventDefault();
    B(true);
    try {
      if (!editing) {
        N((await unlock(record, pass)).text);
        E(true);
      } else {
        const encrypted = await lock({ text: note }, pass);
        if (get().s.journal[d]?.private?.locked !== record?.locked)
          return say("Page changed elsewhere. Close and reopen.");
        change(
          (x) => {
            (x.journal[d] ??= {}).private = encrypted;
          },
          "Private entry locked",
          true,
        );
      }
    } catch {
      say("Could not open private entry. Check the password.");
    } finally {
      B(false);
    }
  }
  return (
    <Sheet title={"Private note · " + fmt(d)}>
      <p>
        Only the text in this panel is encrypted. Keep the password for this
        day. Closing without saving discards changes.
      </p>
      <form onSubmit={submit}>
        {!editing || !record ? (
          <Field
            required
            type="password"
            label={record ? "Password" : "Set a password (12+ characters)"}
            minLength={12}
            value={pass}
            on={P}
          />
        ) : null}
        {editing && (
          <Field
            area
            rows={7}
            required
            label="Private entry"
            value={note}
            on={N}
          />
        )}
        {!busy && <Save>{editing ? "Save and lock" : "Unlock"}</Save>}
      </form>
    </Sheet>
  );
}
