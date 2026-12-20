import { createFileRoute } from "@tanstack/react-router";
import { ReptaGame } from "@/game/ReptaGame";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  return <ReptaGame />;
}
