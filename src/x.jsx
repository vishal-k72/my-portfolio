import React, { useState } from "react";
// import "./ClickableText.css";
import NotebookApp from "./new/NotebookApp";

export default function ClickableText({ text = "------" }) {
  const [showNotebookApp, setShowNotebookApp] = useState(false);

  const handleOpen = () => {
    setShowNotebookApp(true);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      handleOpen();
    }
  };

  if (showNotebookApp) {
    return <NotebookApp />;
  }

  return (
    <span
      className="clickable-text"
      role="button"
      tabIndex={0}
      onClick={handleOpen}
      onKeyDown={handleKeyDown}
    >
      {text}
    </span>
  );
}