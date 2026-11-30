# Stammify

> Menschen verbinden. Erinnerungen sichern. Herkunft belegen.

Stammify ist eine digitale Familienchronik, in der Familien gemeinsam Stammbäume, Geschichten, Fotos und Quellen pflegen.

## Lokal starten

Voraussetzung: Node.js, npm und eine erreichbare PostgreSQL-Datenbank.

1. Abhängigkeiten installieren: `npm install`
2. `.env.example` nach `.env` kopieren und `DATABASE_URL`, `NEXTAUTH_SECRET` sowie `NEXTAUTH_URL` setzen.
3. Datenbankschema anlegen: `npm run db:migrate`
4. Beispieldaten einspielen (optional): `npm run db:seed`
5. Entwicklungsserver starten: `npm run dev`

Die App ist anschließend unter `http://localhost:3000` erreichbar. Für lokale Magic-Links kann ein SMTP-Testserver wie Mailpit auf `localhost:1025` verwendet werden. Alternativ lassen sich `RESEND_API_KEY` und ein verifizierter `EMAIL_FROM` konfigurieren.

## Datenbankbefehle

- `npm run db:migrate` erstellt in der Entwicklung eine Migration und wendet sie an.
- `npm run db:deploy` wendet vorhandene Migrationen in einer bereitgestellten Umgebung an.
- `npm run db:seed` spielt die wiederholbar angelegten Beispieldaten ein.
- `npm run db:studio` öffnet Prisma Studio.

Die Migration `202611300000_init` bildet das vollständige Schema ab. Auf einer bestehenden Datenbank, deren Tabellen bereits mit `prisma db push` angelegt wurden und deren Schema diesem Stand entspricht, die Baseline vor dem ersten `db:deploy` als angewendet markieren:

```sh
npx prisma migrate resolve --applied 202611300000_init
npm run db:deploy
```

Auf einer leeren Datenbank genügt `npm run db:deploy`.

## Dokumentation

| Dokument | Inhalt |
|---|---|
| [Konzept](docs/konzept.md) | Produktkonzept und Geschäftsmodell |
| [MVP](docs/mvp.md) | Scope und Priorisierung |
| [Wettbewerb](docs/wettbewerb.md) | Marktverortung |
