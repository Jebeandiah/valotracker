import { updatePlayer } from "../lib/db/players"

export default async function Home() {  // ← add async
  let error = null

  try {
    await updatePlayer("Jebeandiah", "JEB")  
  } catch (e) {
    error = `Could not find player: ${e}`  // ← store error in a variable
  }
try {
    await updatePlayer("GriddyInOhio", "SUSSY")  
  } catch (e) {
    error = `Could not find player: ${e}`  // ← store error in a variable
  }
  return (
    <div className="flex flex-col flex-1 items-center justify-center bg-zinc-50 font-sans dark:bg-black">
      {error && (
        <p className="text-red-500">{error}</p>  // ← render it instead of alert
      )}
      <main>
        
      </main>
    </div>
  )
}