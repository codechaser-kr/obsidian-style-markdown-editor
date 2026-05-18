import type { ParsedEmbedToken } from "@codechaser-kr/obsidian-markdown-parser";

import type { MarkdownEditorActions } from "@/types";

interface PdfEmbedViewerParams {
  actions?: MarkdownEditorActions;
  document: Document;
  embed: ParsedEmbedToken;
  resolvedUrl: string;
}

const PDF_MENU_ITEMS = [
  {
    action: "openFileInNewTab",
    label: "새 탭에서 열기",
  },
  {
    action: "openFileInRightPane",
    label: "우측 화면에서 열기",
  },
  {
    action: "openFileInNewWindow",
    label: "새 창에서 열기",
  },
  {
    action: "renameFile",
    label: "이름 변경",
  },
  {
    action: "moveFile",
    label: "파일을 다음 위치로 이동",
  },
  {
    action: "bookmarkFile",
    label: "북마크",
  },
  {
    action: "copyPath",
    label: "경로 복사",
  },
  {
    action: "openInDefaultApp",
    label: "기본 앱에서 열기",
  },
  {
    action: "revealInFileExplorer",
    label: "파일 탐색기에서 보기",
  },
] as const;

function createPdfMenu(
  document: Document,
  actions: MarkdownEditorActions | undefined,
  targetPath: string,
) {
  const menu = document.createElement("div");
  const menuButton = document.createElement("button");
  const menuContent = document.createElement("div");

  menu.className = "markdown-pdf-menu";
  menuButton.className = "markdown-pdf-menu__trigger";
  menuButton.setAttribute("aria-expanded", "false");
  menuButton.setAttribute("aria-label", "PDF 메뉴 열기");
  menuButton.textContent = "...";
  menuButton.type = "button";

  menuContent.className = "markdown-pdf-menu__content";
  menuContent.hidden = true;
  menuContent.setAttribute("role", "menu");

  for (const item of PDF_MENU_ITEMS) {
    const action = actions?.[item.action];
    const button = document.createElement("button");

    button.className = "markdown-pdf-menu__item";
    button.disabled = !action;
    button.setAttribute("role", "menuitem");
    button.textContent = item.label;
    button.type = "button";

    button.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();

      action?.(targetPath);
      menuButton.setAttribute("aria-expanded", "false");
      menuContent.hidden = true;
    });

    menuContent.appendChild(button);
  }

  menuButton.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();

    const isOpen = menuContent.hidden;

    menuButton.setAttribute("aria-expanded", isOpen ? "true" : "false");
    menuContent.hidden = !isOpen;
  });

  menu.appendChild(menuButton);
  menu.appendChild(menuContent);

  return menu;
}

function createPdfToolbar(
  document: Document,
  actions: MarkdownEditorActions | undefined,
  embed: ParsedEmbedToken,
) {
  const title = document.createElement("span");
  const toolbar = document.createElement("div");

  title.className = "markdown-pdf-toolbar__title";
  title.textContent = embed.label || embed.targetPath;

  toolbar.className = "markdown-pdf-toolbar";
  toolbar.appendChild(title);
  toolbar.appendChild(createPdfMenu(document, actions, embed.targetPath));

  return toolbar;
}

export function createPdfEmbedViewer({
  actions,
  document,
  embed,
  resolvedUrl,
}: PdfEmbedViewerParams) {
  const container = document.createElement("div");
  const canvas = document.createElement("div");
  const link = document.createElement("a");

  container.className = "markdown-pdf-viewer";
  container.setAttribute("data-testid", "markdown-pdf-embed-viewer");

  canvas.className = "markdown-pdf-canvas";
  canvas.setAttribute("data-pdf-page", String(embed.pdfPage ?? 1));

  link.className = "markdown-pdf-canvas__link";
  link.href = resolvedUrl;
  link.rel = "noreferrer";
  link.target = "_blank";
  link.textContent = "PDF 미리보기";

  canvas.appendChild(link);
  container.appendChild(createPdfToolbar(document, actions, embed));
  container.appendChild(canvas);

  return container;
}
