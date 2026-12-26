import { Dela_Gothic_One, Schibsted_Grotesk } from "next/font/google";

const grotesk = Schibsted_Grotesk({ subsets: ["latin", "latin-ext"], variable: "--font-grotesk" });
const dela = Dela_Gothic_One({ weight: "400", subsets: ["latin", "latin-ext"], variable: "--font-dela" });

export const englishFonts = `${grotesk.variable} ${dela.variable}`;
