export function buildGmailQuery(
  prompt: string,
  email?: string,
  subject?: string
) {
  let parts: string[] = [];

  if (email && email.includes("@")) {
    if (/sent to|email to|to\s+\S+@\S+/i.test(prompt)) {
      parts.push(`to:${email}`);
    } else if (/from\s+\S+@\S+/i.test(prompt)) {
      parts.push(`from:${email}`);
    } else {
      // 🔥 DEFAULT: dono
      parts.push(`(from:${email} OR to:${email})`);
    }
  }

  if (subject) {
    parts.push(`subject:${subject}`);
  }

  parts.push("in:anywhere");

  return parts.join(" ");
}
