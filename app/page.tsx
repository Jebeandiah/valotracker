// app/page.tsx
import { NameTagSearch } from "@/components/NameTagSearch"

export default async function Home() {
  return(
    <div className="bg-amber-50">
      <NameTagSearch></NameTagSearch>
    </div>
  )
}
