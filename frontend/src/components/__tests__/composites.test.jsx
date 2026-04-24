import { render, screen } from "@testing-library/react";
import { DomainTile, GridSignalBanner, BenchBar } from "../composites.jsx";

test("DomainTile electricity sets --domain-color CSS variable", () => {
  const { container } = render(
    <DomainTile domain="electricity" value={487} unit="kgCO₂" />
  );
  const style = container.firstChild.style.getPropertyValue("--domain-color");
  expect(style).toBeTruthy();
});

test("DomainTile transport renders estimated tag", () => {
  render(<DomainTile domain="transport" value={842} unit="kgCO₂" />);
  expect(screen.getByText("estimated")).toBeInTheDocument();
});

test("DomainTile heating renders estimated tag", () => {
  render(<DomainTile domain="heating" value={900} unit="kgCO₂" />);
  expect(screen.getByText("estimated")).toBeInTheDocument();
});

test("GridSignalBanner green renders GREEN label", () => {
  render(<GridSignalBanner signal="green" hint="Clean energy window" />);
  expect(screen.getByText(/green/i)).toBeInTheDocument();
});

test("GridSignalBanner renders hint text", () => {
  render(<GridSignalBanner signal="green" hint="Clean energy window" />);
  expect(screen.getByText("Clean energy window")).toBeInTheDocument();
});

test("GridSignalBanner amber renders AMBER label", () => {
  render(<GridSignalBanner signal="amber" />);
  expect(screen.getByText(/amber/i)).toBeInTheDocument();
});

test("GridSignalBanner red renders RED label", () => {
  render(<GridSignalBanner signal="red" />);
  expect(screen.getByText(/red/i)).toBeInTheDocument();
});

test("BenchBar renders label and value", () => {
  render(<BenchBar label="Vienna" width={65} value="2 100 kg" color="#3d8283" />);
  expect(screen.getByText("Vienna")).toBeInTheDocument();
  expect(screen.getByText("2 100 kg")).toBeInTheDocument();
});
