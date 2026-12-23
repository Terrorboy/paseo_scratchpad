# Contributing

## Translations

Each language is one JSON file in `client/locales/`. To improve a translation, edit that file and open a pull request. No code changes are needed.

- Change only the text on the right. Keep the keys and their order.
- Keep placeholders such as `{{path}}` and `{{message}}` exactly as they are.
- `en.json` is the source. A new or renamed key goes there first, then into every other file.

The plugin follows the language set in Paseo, so it can only show languages Paseo offers: `ar`, `en`, `es`, `fr`, `ja`, `ko`, `pt-BR`, `ru` and `zh-CN`. When Paseo adds one, add its JSON file, import it in `client/messages.ts`, and add the tag to `tests/locales.test.ts`.

## Before you open a pull request

```bash
npm install
npm run check
```

This checks types, missing translation keys and placeholders, and that no code can send notes outside Paseo.

## License

Contributions are licensed under the [MIT License](LICENSE).
