# Contributing to Owambe Events

Thank you for considering contributing to Owambe Events!

## Development Setup

1. Fork the repository
2. Clone your fork: `git clone https://github.com/your-username/owambe-events.git`
3. Install dependencies: `npm install`
4. Copy `.env.example` to `.env` and configure
5. Start MongoDB and Redis locally
6. Run migrations: `npm run migrate`
7. Seed database (optional): `npm run seed`
8. Start development server: `npm run dev`

## Code Style

- Follow ESLint rules: `npm run lint`
- Write meaningful commit messages
- Add tests for new features
- Update documentation as needed

## Testing

- Run tests: `npm test`
- Run tests in watch mode: `npm run test:watch`
- Ensure all tests pass before submitting PR

## Pull Request Process

1. Create a feature branch: `git checkout -b feature/your-feature`
2. Make your changes
3. Run tests and linting
4. Commit with clear messages
5. Push to your fork
6. Open a Pull Request with description of changes

## Reporting Issues

- Use GitHub Issues
- Include reproduction steps
- Provide error messages and logs
- Specify environment details
