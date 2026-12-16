import { useStore } from "../../lib/store";
import { tutorAsk } from "./bus";

/** Opens the Tutor and asks it something in one action. */
export function useAskTutor() {
  const { setTutor } = useStore();
  return (text: string) => {
    setTutor(true);
    tutorAsk(text);
  };
}
