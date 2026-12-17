<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

[circleci-image]: https://img.shields.io/circleci/build/github/nestjs/nest/master?token=abc123def456
[circleci-url]: https://circleci.com/gh/nestjs/nest

  <p align="center">A progressive <a href="http://nodejs.org" target="_blank">Node.js</a> framework for building efficient and scalable server-side applications.</p>
    <p align="center">
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/v/@nestjs/core.svg" alt="NPM Version" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/l/@nestjs/core.svg" alt="Package License" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/dm/@nestjs/common.svg" alt="NPM Downloads" /></a>
<a href="https://circleci.com/gh/nestjs/nest" target="_blank"><img src="https://img.shields.io/circleci/build/github/nestjs/nest/master" alt="CircleCI" /></a>
<a href="https://discord.gg/G7Qnnhy" target="_blank"><img src="https://img.shields.io/badge/discord-online-brightgreen.svg" alt="Discord"/></a>
<a href="https://opencollective.com/nest#backer" target="_blank"><img src="https://opencollective.com/nest/backers/badge.svg" alt="Backers on Open Collective" /></a>
<a href="https://opencollective.com/nest#sponsor" target="_blank"><img src="https://opencollective.com/nest/sponsors/badge.svg" alt="Sponsors on Open Collective" /></a>
  <a href="https://paypal.me/kamilmysliwiec" target="_blank"><img src="https://img.shields.io/badge/Donate-PayPal-ff3f59.svg" alt="Donate us"/></a>
    <a href="https://opencollective.com/nest#sponsor"  target="_blank"><img src="https://img.shields.io/badge/Support%20us-Open%20Collective-41B883.svg" alt="Support us"></a>
  <a href="https://twitter.com/nestframework" target="_blank"><img src="https://img.shields.io/twitter/follow/nestframework.svg?style=social&label=Follow" alt="Follow us on Twitter"></a>
</p>
  <!--[![Backers on Open Collective](https://opencollective.com/nest/backers/badge.svg)](https://opencollective.com/nest#backer)
  [![Sponsors on Open Collective](https://opencollective.com/nest/sponsors/badge.svg)](https://opencollective.com/nest#sponsor)-->

## Description

[Nest](https://github.com/nestjs/nest) framework TypeScript starter repository.

## Project setup

```bash
$ npm install
```

## Compile and run the project

```bash
# development
$ npm run start

# watch mode
$ npm run start:dev

# production mode
$ npm run start:prod
```

## API documentation

- **Swagger UI:** `http://localhost:3000/api/docs` (path set by `SWAGGER_PATH`). Every `/v1` endpoint documents its request body and its response schema.
- **OpenAPI JSON:** `http://localhost:3000/api/docs-json`, for client code generators.
- **Docs login:** when `DOCS_AUTH_ENABLED` is not `false`, the docs ask for HTTP Basic auth with `DOCS_USERNAME` / `DOCS_PASSWORD`.
- **Postman:** `docs/postman/gifello-v1.postman_collection.json` with the `docs/postman/gifello-local.postman_environment.json` environment. The collection can also be downloaded from `/postman/gifello-v1.postman_collection.json`. Login/register requests store `accessToken` and `refreshToken` in the environment automatically.

All endpoints are versioned under `/v1`. Endpoints marked "Token optional" work anonymously, but an invalid or expired token is answered with `401`, so refresh it instead of sending a stale one.

## Configuration

Copy `.env.example` to `.env`. Besides the database and JWT values:

### Media uploads

| Variable | Purpose |
| --- | --- |
| `PUBLIC_BASE_URL` | Public origin used to build media URLs. Defaults to `https://gifello.app` when `NODE_ENV=production`, else `http://localhost:<PORT>`. |
| `STORAGE_DRIVER` | `local` (server disk). S3 can be added later as another driver behind `STORAGE_DRIVER`. |
| `UPLOADS_DIR` | Folder for uploaded files (default `uploads`, git-ignored). Served at `/uploads/...`. |
| `MEDIA_MAX_FILE_MB` | Upload size limit per file (default 100). |

Upload with `POST /v1/media/upload` (multipart: `file`, optional `thumbnail`, `purpose` = `POST`, `VIDEO`, `STORY`, `AVATAR` or `CHAT`). Then send the returned `mediaUrl` / `storageKey` when creating posts, stories or chat messages.

### E-mail (verification and password reset codes)

Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` and `MAIL_FROM`. Without `SMTP_HOST` no mail is sent; the code is printed to the server log in development.

Password reset flow:

1. `POST /v1/auth/password-reset/request` with `{ "email": "..." }`. A 6-digit code is e-mailed.
2. `POST /v1/auth/password-reset/verify` with `{ "email": "...", "code": "123456" }` returns a `resetToken`.
3. `POST /v1/auth/password-reset/confirm` with `{ "token": "<resetToken>", "newPassword": "..." }`.

Limits: each code allows 5 tries, and at most 5 codes are sent per account per hour.

> In development (`NODE_ENV` other than `production`) responses also contain `verificationCode` / `resetCode`. **Always run production with `NODE_ENV=production`.**

### Push notifications

The app registers its device token with `POST /v1/notifications/devices` (`platform`: `IOS` or `ANDROID`) after login, and removes it with `POST /v1/notifications/devices/unregister` on logout. Tokens are also removed by logout-all and password reset.

| Platform | Variables |
| --- | --- |
| iOS (APNs, token auth `.p8`) | `APNS_KEY_ID`, `APNS_TEAM_ID`, `APNS_BUNDLE_ID`, `APNS_PRIVATE_KEY` (key contents, `\n` allowed), `APNS_PRODUCTION` (`true` for App Store/TestFlight builds) |
| Android (FCM HTTP v1, service account) | `FCM_PROJECT_ID`, `FCM_CLIENT_EMAIL`, `FCM_PRIVATE_KEY` |

A platform whose variables are empty is skipped with a warning at startup.

## Run tests

```bash
# unit tests
$ npm run test

# e2e tests
$ npm run test:e2e

# test coverage
$ npm run test:cov
```

## Deployment

When you're ready to deploy your NestJS application to production, there are some key steps you can take to ensure it runs as efficiently as possible. Check out the [deployment documentation](https://docs.nestjs.com/deployment) for more information.

If you are looking for a cloud-based platform to deploy your NestJS application, check out [Mau](https://mau.nestjs.com), our official platform for deploying NestJS applications on AWS. Mau makes deployment straightforward and fast, requiring just a few simple steps:

```bash
$ npm install -g @nestjs/mau
$ mau deploy
```

With Mau, you can deploy your application in just a few clicks, allowing you to focus on building features rather than managing infrastructure.

## Resources

Check out a few resources that may come in handy when working with NestJS:

- Visit the [NestJS Documentation](https://docs.nestjs.com) to learn more about the framework.
- For questions and support, please visit our [Discord channel](https://discord.gg/G7Qnnhy).
- To dive deeper and get more hands-on experience, check out our official video [courses](https://courses.nestjs.com/).
- Deploy your application to AWS with the help of [NestJS Mau](https://mau.nestjs.com) in just a few clicks.
- Visualize your application graph and interact with the NestJS application in real-time using [NestJS Devtools](https://devtools.nestjs.com).
- Need help with your project (part-time to full-time)? Check out our official [enterprise support](https://enterprise.nestjs.com).
- To stay in the loop and get updates, follow us on [X](https://x.com/nestframework) and [LinkedIn](https://linkedin.com/company/nestjs).
- Looking for a job, or have a job to offer? Check out our official [Jobs board](https://jobs.nestjs.com).

## Support

Nest is an MIT-licensed open source project. It can grow thanks to the sponsors and support by the amazing backers. If you'd like to join them, please [read more here](https://docs.nestjs.com/support).

## Stay in touch

- Author - [Kamil Myśliwiec](https://twitter.com/kammysliwiec)
- Website - [https://nestjs.com](https://nestjs.com/)
- Twitter - [@nestframework](https://twitter.com/nestframework)

## License

Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).
