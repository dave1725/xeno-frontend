// Deprecated: This path used to host a custom email sign-in page.
// With Google OAuth, this route should not be used. Return 404.
import { notFound } from 'next/navigation'
export default function Page() {
  notFound()
}
