# Taurus Volat

PWA per prestarsi libri gratis tra lettori di Torino: catalogo personale, visibilità per copia, prestiti con scadenza, stati di lettura e recensioni.

Progetto scolastico, MVP entro l'8 dicembre 2026. Le istruzioni complete per lo sviluppo sono in [CLAUDE.md](./CLAUDE.md).

## Avvio in locale

```bash
pnpm install
cp .env.example .env.local   # poi compila i valori
pnpm dev
```

Prima di ogni push: `pnpm lint && pnpm typecheck && pnpm build`.
