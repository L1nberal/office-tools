import { Dela_Gothic_One, Hanken_Grotesk } from "next/font/google";

/** The English body font has no Vietnamese letters, so this one stands in for it. */
const grotesk = Hanken_Grotesk({ subsets: ["vietnamese", "latin"], variable: "--font-grotesk" });
const dela = Dela_Gothic_One({ weight: "400", subsets: ["vietnamese", "latin"], variable: "--font-dela" });

export const vietnameseFonts = `${grotesk.variable} ${dela.variable}`;
