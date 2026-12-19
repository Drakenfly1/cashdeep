export function Avatar({ name }: { name: string }) {
  return (
    <span className={"avatar a" + (name.charCodeAt(0) % 5)}>
      {name
        .split(/\s+/)
        .slice(0, 2)
        .map((n) => n[0])
        .join("")
        .toUpperCase()}
    </span>
  );
}
