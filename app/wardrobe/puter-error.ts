const messages: Record<string, string> = {
  phone_verification_required:
    "Puter requires phone verification. Complete it in the Puter window before editing.",
  card_verification_required:
    "Puter requires card verification. Complete it only on Puter’s site if you wish to continue.",
  email_verification_required: "Verify your email with Puter before editing.",
  popup_blocked:
    "Allow pop-ups for Drape in this browser, then select Edit again.",
  auth_window_closed:
    "Puter closed before approval. Select Edit and keep the window open until approval finishes.",
  unsupported_origin:
    "Open Drape directly in a browser tab to edit this photo.",
  moderation_flagged:
    "The image provider declined this photo. Try a photo showing only the garment.",
  upstream_failed:
    "The image provider failed to generate an edit. Try again later.",
  invalid_token: "Your Puter sign-in has expired. Reconnect Puter to continue.",
  unauthorized:
    "Puter did not authorize this edit. Reconnect Puter to continue.",
  permission_denied:
    "Puter did not grant access. Check the account selected for Drape.",
  bad_request: "Puter rejected the image request. Try another photo.",
  network_error:
    "Drape couldn’t reach Puter. Check your connection and try again.",
  insufficient_funds: "Your Puter balance is too low for this edit.",
  too_many_requests:
    "Puter is limiting requests. Wait a few minutes before trying again.",
};

// Show only known messages. Provider errors can also include private request details.
export function puterError(cause: unknown) {
  const parts: string[] = [];
  function collect(value: unknown, depth = 0) {
    if (typeof value === "string") parts.push(value.toLowerCase());
    if (depth >= 3 || !value || typeof value !== "object") return;
    for (const key of [
      "errorCode",
      "code",
      "error",
      "message",
      "msg",
      "cause",
      "data",
    ]) {
      collect((value as Record<string, unknown>)[key], depth + 1);
    }
  }
  collect(cause);
  const text = parts.join(" ");
  for (const [code, message] of Object.entries(messages)) {
    if (text.includes(code)) return message;
  }
  if (/captcha|verification|verify your/.test(text))
    return "Puter couldn’t verify your account. Check your account directly on Puter, then return here and select Edit.";
  if (text.includes("upstream_"))
    return "The image provider is unavailable or rejected the request. Try again later.";
  return "Puter couldn’t complete this edit. Your original photo is still available.";
}
