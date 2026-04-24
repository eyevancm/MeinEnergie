import { render, screen } from "@testing-library/react";
import { Button, Badge, Card } from "../primitives.jsx";

test("Button renders label prop", () => {
  render(<Button label="Test" />);
  expect(screen.getByText("Test")).toBeInTheDocument();
});

test("Button renders children", () => {
  render(<Button>Click me</Button>);
  expect(screen.getByText("Click me")).toBeInTheDocument();
});

test("Button primary variant applies correct background", () => {
  const { container } = render(<Button label="X" variant="primary" />);
  const btn = container.firstChild;
  expect(btn.style.background).toBeTruthy();
});

test("Badge renders children", () => {
  render(<Badge tone="success">Clean</Badge>);
  expect(screen.getByText("Clean")).toBeInTheDocument();
});

test("Card renders title and children", () => {
  render(<Card title="My Card"><p>content</p></Card>);
  expect(screen.getByText("My Card")).toBeInTheDocument();
  expect(screen.getByText("content")).toBeInTheDocument();
});
