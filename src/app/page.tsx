import { APP_NAME, APP_TAGLINE } from "@/lib/config";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-4 px-4 py-16">
      <h1 className="font-serif text-4xl font-semibold">{APP_NAME}</h1>
      <p className="text-lg">{APP_TAGLINE}</p>
      <p className="text-sm opacity-80">
        Cataloga i tuoi libri, scegli chi può vederli e prestali gratis ad altri
        lettori della città. Presto qui potrai registrarti.
      </p>
    </main>
  );
}
