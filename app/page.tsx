// app/page.tsx
import { NameTagSearch } from "@/components/NameTagSearch"

export default async function Home() {
  return(
<main className="pt-16 sm:pt-24 px-4">
      <NameTagSearch />
    </main>
  )
}
