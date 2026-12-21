import { redirect } from "next/navigation"

/** The public catalogue lives on the homepage. This route keeps older /services links working. */
export default function ServicesIndexPage() {
  redirect("/")
}
