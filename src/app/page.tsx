import { redirect } from "next/navigation";

/**
 * The platform lives under /booking. The root is a convenience redirect.
 */
export default function Home() {
  redirect("/booking");
}
