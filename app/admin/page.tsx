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
            <p>Garment photo edits use the viewer’s own Puter account.</p>
            <p>
              Descriptions and style analysis ·{" "}
              {process.env.OPENAI_API_KEY
                ? "Server key configured"
                : "Server key required"}
            </p>
          </>
        ) : (
          <p>Administrator access required.</p>
        )}
      </main>
    </>
  );
}
