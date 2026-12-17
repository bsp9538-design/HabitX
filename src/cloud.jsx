import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { lock, unlock } from "./files";
import { migrate } from "./core";
import { get, snapshot, replace, say } from "./store";
import { Sheet, Field } from "./ui";
const url = import.meta.env.VITE_SUPABASE_URL,
  key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
export const linked = !!(url && key && location.protocol === "https:");
const client = linked
  ? createClient(url, key, { auth: { flowType: "pkce" } })
  : null;
export function Cloud() {
  const [user, U] = useState(null),
    [pass, P] = useState(""),
    [busy, B] = useState(false);
  useEffect(() => {
    if (!client) return;
    const { data } = client.auth.onAuthStateChange((_, session) =>
      U(session?.user || null),
    );
    return () => data.subscription.unsubscribe();
  }, []);
  async function sync(push) {
    B(true);
    try {
      const table = client.from("habitx_notebooks");
      const { data: row, error } = await table
        .select("payload,revision")
        .eq("owner", user.id)
        .maybeSingle();
      if (error) throw error;
      if (push) {
        if (row) {
          await unlock(row.payload, pass);
          if (!confirm("Replace the encrypted cloud copy for this account?"))
            return;
        }
        const value = {
          payload: await lock(get().s, pass),
          revision: (row?.revision || 0) + 1,
          owner: user.id,
        };
        const result = await (
          row
            ? table
                .update(value)
                .eq("owner", user.id)
                .eq("revision", row.revision)
            : table.insert(value)
        )
          .select("revision")
          .single();
        if (result.error) throw result.error;
        say("Encrypted copy uploaded");
      } else {
        if (!row) return say("No cloud copy found");
        const s = migrate(await unlock(row.payload, pass));
        if (confirm("Replace this notebook with the cloud copy?")) {
          await snapshot(get().s);
          replace(s);
        }
      }
    } catch {
      say("Check your password, account and connection. No restore completed.");
    } finally {
      B(false);
    }
  }
  return (
    <Sheet title="Cloud transfer">
      {user ? (
        <>
          <p>{user.email}</p>
          <Field
            label="Backup password (at least 12 characters)"
            type="password"
            value={pass}
            on={P}
          />
          <button
            className="primary full"
            disabled={busy || pass.length < 12}
            onClick={() => sync(true)}
          >
            Upload encrypted copy
          </button>
          <button
            className="full"
            disabled={busy || pass.length < 12}
            onClick={() => sync(false)}
          >
            Restore cloud copy
          </button>
          <button onClick={() => client.auth.signOut()}>Sign out</button>
        </>
      ) : (
        ["google", "apple"].map((provider) => (
          <button
            className="full"
            key={provider}
            onClick={() =>
              client.auth.signInWithOAuth({
                provider,
                options: { redirectTo: location.origin + location.pathname },
              })
            }
          >
            Continue with {provider}
          </button>
        ))
      )}
      <p>
        Transfers replace the destination. Keep your backup password safe. It
        cannot be recovered.
      </p>
    </Sheet>
  );
}
