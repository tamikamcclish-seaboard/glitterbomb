# React Development Standards

> **Audience:** AI agents and human developers  
> **Owner:** Jake Sweany  
> **Last Updated:** 2026-02-13  
> **Version:** 1.0

---

## Purpose

This document defines React-specific development standards, combining component design, hooks usage, state management, naming conventions, testing, and security practices.

### Agent Usage Note

When generating React code, agents must follow these patterns and conventions. Components must be functional (not class-based unless wrapping error boundaries), use TypeScript with `.tsx` extensions, and follow the naming conventions below.

---

## 1. Component Design

### Single Responsibility

Each component should do **one thing well**. Split complex components into smaller ones.

### Readable Component Structure

Define props and state interfaces at the top of the file:

```tsx
interface Props {
    title: string;
    isEnabled: boolean;
    onClick: () => void;
}

const Button: React.FC<Props> = ({ title, isEnabled, onClick }) => {
    return (
        <button disabled={!isEnabled} onClick={onClick}>
            {title}
        </button>
    );
};
```

### Composition Over Props

Use composition instead of passing too many props:

```tsx
const Card = ({ children }: { children: React.ReactNode }) => (
    <div className="card">{children}</div>
);

const App = () => (
    <Card>
        <h1>Title</h1>
        <p>Description</p>
    </Card>
);
```

### Rules

- Favor **functional components** over class components.
- Only **one React component per file**.
- Do not use mixins.
- Use `.tsx` extensions for all React component files.

---

## 2. Hooks Usage

### Side Effects

Move side-effect logic to helper functions for readability:

```tsx
useEffect(() => {
    fetchData();
}, []);

const fetchData = async () => {
    const response = await fetch('/api/data');
    setData(await response.json());
};
```

### Performance

Minimize dependencies with `useCallback` and `useMemo`:

```tsx
const memoizedValue = useMemo(() => expensiveCalculation(input), [input]);
const memoizedHandler = useCallback(() => handleClick(value), [value]);
```

### Custom Hooks

Extract repetitive logic into reusable hooks:

```tsx
const useWindowSize = () => {
    const [size, setSize] = useState({ width: 0, height: 0 });

    useEffect(() => {
        const updateSize = () =>
            setSize({ width: window.innerWidth, height: window.innerHeight });
        window.addEventListener('resize', updateSize);
        updateSize();
        return () => window.removeEventListener('resize', updateSize);
    }, []);

    return size;
};
```

---

## 3. State Management

### Redux (Global State)

All data operations and state management use **Redux** with unidirectional flow. See [ARCHITECTURE.md](ARCHITECTURE.md) §State Management.

### Local State

Use `useState` for simple local state and `useReducer` for complex local state:

```tsx
const reducer = (state: number, action: 'increment' | 'decrement') => {
    switch (action) {
        case 'increment': return state + 1;
        case 'decrement': return state - 1;
        default: return state;
    }
};

const [count, dispatch] = useReducer(reducer, 0);
```

### Rules

- Store only **minimal, necessary state**. Derive computed data from existing state.
- Do not duplicate state that can be computed.
- Avoid mutating state when working with arrays — create new arrays.
- Treat props as **read-only**. Never modify them.

---

## 4. Naming Conventions

| Element | Convention | Example |
|---------|-----------|---------|
| Component files | PascalCase | `Header.tsx`, `CookieBanner.tsx` |
| Non-component files | camelCase | `myUtilityFile.ts`, `fetchApi.ts` |
| Test files | Same name + `.test` | `CookieBanner.test.ts` |
| CSS files | Same as component | `CookieBanner.css` |
| Attribute names | camelCase | `className`, `onClick` |
| Variable names | camelCase | `myVariableName` |
| Variable names | No numbers or special characters | |
| Multi-file components | Folder per component | `CookieBanner/index.tsx`, `CookieBanner/CookieBanner.css` |

---

## 5. Conditional Rendering

### Short-Circuit Rendering

```tsx
const Component = () => isLoading ? <Spinner /> : <Content />;
```

### Guard Against Null/Undefined

Use optional chaining and nullish coalescing:

```tsx
const userName = user?.profile?.name ?? 'Guest';
```

---

## 6. Event Handling

### Define Handlers Outside JSX

Avoid inline functions to improve readability and prevent re-renders:

```tsx
const handleClick = () => console.log('Clicked!');
return <button onClick={handleClick}>Click Me</button>;
```

### Prevent Default Behavior

```tsx
const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log('Form submitted');
};
```

---

## 7. Error Handling

### API Errors

Catch errors and provide fallback logic:

```tsx
const fetchData = async () => {
    try {
        const response = await fetch('/api/data');
        if (!response.ok) throw new Error('Failed to fetch');
        setData(await response.json());
    } catch (error) {
        console.error(error);
    }
};
```

### Error Boundaries

Implement error boundaries to handle UI crashes:

```tsx
class ErrorBoundary extends React.Component {
    state = { hasError: false };

    static getDerivedStateFromError() {
        return { hasError: true };
    }

    render() {
        if (this.state.hasError) {
            return <h1>Something went wrong.</h1>;
        }
        return this.props.children;
    }
}
```

---

## 8. Reusability Patterns

### Higher-Order Components (HOCs)

```tsx
const withLoading = <P extends object>(Component: React.ComponentType<P>) => {
    return (props: P & { isLoading: boolean }) => (
        props.isLoading ? <Spinner /> : <Component {...props} />
    );
};
```

### Render Props

```tsx
const DataProvider = ({ render }: { render: (data: Data) => React.ReactNode }) => {
    const data = useFetchData();
    return render(data);
};
```

---

## 9. Security

- **Never** use `dangerouslySetInnerHTML` without DOMPurify sanitization.
- Validate and encode user input for dynamic URLs.
- See [SECURITY.md](SECURITY.md) §Frontend Security for full details.

---

## 10. Testing

### Unit Tests

- Test components in isolation using **Jest** and **React Testing Library**.
- Do not test more than one thing per test.
- No logic within test code.
- Mock API calls — never hit real network/database in tests.

```tsx
it('renders correctly', () => {
    const { getByText } = render(<Button title="Click me" />);
    expect(getByText('Click me')).toBeInTheDocument();
});
```

### Snapshot Testing

```tsx
it('matches snapshot', () => {
    const tree = renderer.create(<MyComponent />).toJSON();
    expect(tree).toMatchSnapshot();
});
```

### Naming

- Test files use the same name as the file they test: `CookieBanner.test.ts`

---

## 11. CSS

- **Avoid inline CSS** wherever possible.
- Pick a CSS naming convention (**BEM** or **SUIT**) and follow it consistently.
- CSS files are named the same as the component: `CookieBanner.css`
- Split code into respective files: TypeScript, test, and CSS.

---

## 12. Accessibility (A11y)

All React components must be accessible to users with disabilities. Follow WCAG 2.1 Level AA as the minimum standard.

### Semantic HTML

- Use semantic elements (`<button>`, `<nav>`, `<main>`, `<section>`, `<header>`) instead of generic `<div>` and `<span>` with click handlers.
- Use `<a>` for navigation and `<button>` for actions — never the reverse.

### ARIA Attributes

- Add `aria-label` or `aria-labelledby` to interactive elements that lack visible text labels.
- Use `aria-live` regions for dynamic content updates (toasts, notifications, loading states).
- Use `role` attributes only when semantic HTML is insufficient.

```tsx
// ❌ Bad — div with click handler
<div onClick={handleSubmit}>Submit</div>

// ✅ Good — semantic button
<button onClick={handleSubmit} aria-label="Submit order form">Submit</button>
```

### Keyboard Navigation

- All interactive elements must be reachable via **Tab** key.
- Custom components must handle `onKeyDown` for Enter and Space (button-like behavior).
- Focus management: when opening modals, move focus into the modal; on close, return focus to the trigger.
- Never remove the default focus outline without providing a visible alternative.

### Color & Contrast

- Text must meet **WCAG AA contrast ratio**: 4.5:1 for normal text, 3:1 for large text.
- Never rely on color alone to convey information — pair with icons, labels, or patterns.

### Forms

- Every `<input>` must have an associated `<label>` (via `htmlFor` / `id` pairing or wrapping).
- Error messages must be programmatically associated with their input (`aria-describedby`).
- Required fields must be indicated visually and with `aria-required="true"`.

```tsx
<label htmlFor="email">Email address</label>
<input
  id="email"
  type="email"
  aria-required="true"
  aria-describedby="email-error"
/>
{error && <span id="email-error" role="alert">{error}</span>}
```

### Images & Media

- All `<img>` elements must have an `alt` attribute. Decorative images use `alt=""`.
- Video content should include captions or transcripts.

### Testing

- Use **eslint-plugin-jsx-a11y** to catch accessibility issues during development.
- Include A11y checks in component tests using **jest-axe**:

```tsx
import { axe, toHaveNoViolations } from 'jest-axe';
expect.extend(toHaveNoViolations);

it('has no accessibility violations', async () => {
  const { container } = render(<MyComponent />);
  const results = await axe(container);
  expect(results).toHaveNoViolations();
});
```

---

## 13. Bug Avoidance

- Use optional chaining (`?.`) for nullable values.
- Use **PropTypes** or TypeScript type checking to validate props.
- Create **pure functions** and avoid side effects.
- Avoid mutating state when working with arrays.
- Treat props as read-only.

---

## 14. Build Issues

### File Rename Build Failures

If renaming source files causes build failures on the server:

1. Log into the server/environment.
2. Delete the existing source folders:
   ```bash
   rm -rf /home/ecidev/dev/<app>/main/dist/src/<module>
   rm -rf /home/ecidev/dev/<app>/main/src/<module>
   ```
3. Redeploy the build.

---

## Revision Log

| Date | Author | Description |
|------|--------|-------------|
| 2026-02-13 | Ryan Mitchell | Initial creation — consolidated from Innovation wiki |
| 2026-02-13 | Ryan Mitchell | Added §12 Accessibility (A11y) |
