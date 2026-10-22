// Edit these to match your real links.
export const site = {
  name: "Abhisek Praharaj",
  title: "Abhisek Praharaj · Blog",
  description:
    "A personal blog by Abhisek Praharaj featuring ideas, insights, and stories across technology, culture, life, and more.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  portfolio: "https://praharajdev.vercel.app",
  email: "abhisekpraharaj246@gmail.com",
  social: [
    { label: "GitHub", href: "https://github.com/praharaj03", icon: "github" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/praharajabhisek", icon: "linkedin" },
    { label: "X / Twitter", href: "https://x.com/praharaj25", icon: "twitter" },
  ] as const,
};
