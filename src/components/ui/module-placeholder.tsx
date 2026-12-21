import { ActionLink, Card } from "./surfaces";

export function ModulePlaceholder({ title }: { title: string }) {
  return (
    <Card>
      <h1>{title}</h1>
      <p>This section will be available in a later milestone.</p>
      <ActionLink href="/">Back to Home</ActionLink>
    </Card>
  );
}
