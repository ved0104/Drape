import { hordeEnabled } from "../horde";
import { aiEnabled } from "../gemini";
import { Header } from "../header";
import { currentUser } from "../auth";
export default async function Admin() {
  const user = await currentUser();
  return (
    <>
      <Header />
      <main className="wrap control info">
        <h1>AI settings</h1>
        {user?.admin ? (
          <>
            <p>
              Stable Horde photo edits ·{" "}
              {hordeEnabled
                ? "Server key configured"
                : "Registered key required"}
            </p>
            <p>
              Gemini descriptions and style analysis ·{" "}
              {aiEnabled ? "Server key configured" : "Server key required"}
            </p>
          </>
        ) : (
          <p>Administrator access required.</p>
        )}
      </main>
    </>
  );
}
