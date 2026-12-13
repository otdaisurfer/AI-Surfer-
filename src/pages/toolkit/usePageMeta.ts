import { useEffect } from "react";

type PageMeta = {
  title: string;
  description?: string;
  robots?: string;
};

export function usePageMeta({ title, description, robots }: PageMeta) {
  useEffect(() => {
    const previousTitle = document.title;
    document.title = title;

    const descriptionTag = description ? upsertMeta("description", description) : null;
    const robotsTag = robots ? upsertMeta("robots", robots) : null;

    return () => {
      document.title = previousTitle;
      descriptionTag?.restore();
      if (robotsTag) {
        document.head.querySelector('meta[name="robots"]')?.remove();
      }
    };
  }, [title, description, robots]);
}

function upsertMeta(name: string, content: string) {
  const selector = `meta[name="${name}"]`;
  let element = document.head.querySelector(selector);
  const created = !element;
  const previous = element?.getAttribute("content") ?? null;

  if (!element) {
    element = document.createElement("meta");
    element.setAttribute("name", name);
    document.head.append(element);
  }

  element.setAttribute("content", content);

  return {
    restore() {
      if (created) {
        element?.remove();
        return;
      }
      if (previous === null) element?.removeAttribute("content");
      else element?.setAttribute("content", previous);
    },
  };
}
