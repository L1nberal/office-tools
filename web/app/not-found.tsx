import Link from "next/link";
import { ProsePage } from "@/components/prose-page";

export default function NotFound() {
  return (
    <ProsePage title="Page not found">
      <p>This address doesn&apos;t lead anywhere. <Link href="/">See all the tools</Link> instead.</p>
    </ProsePage>
  );
}
