// Edit these to match your real links.
export const site = {
  name: "Abhisek Praharaj",
  title: "Abhisek Praharaj · Blog",
  description:
    "Practical notes on software engineering, web development and building things that last.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  portfolio: "https://praharajdev.vercel.app",
  email: "abhisekpraharaj246@gmail.com",
  social: [
    { label: "GitHub", href: "https://github.com/YOUR_GITHUB_USERNAME", icon: "github" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/YOUR_LINKEDIN_USERNAME", icon: "linkedin" },
    { label: "X / Twitter", href: "https://x.com/YOUR_X_USERNAME", icon: "twitter" },
  ] as const,
};
