import { CssBaseline, ThemeProvider, createTheme } from "@mui/material";
import { AppRouter } from "./routes/AppRouter";

const theme = createTheme({
  palette: {
    mode: "dark",
    primary: { main: "#4ea3ff" },
    secondary: { main: "#f5a351" },
    success: { main: "#55d38b" },
    warning: { main: "#f5a351" },
    error: { main: "#f76e6e" },
    background: {
      default: "#0b0f14",
      paper: "rgba(24, 32, 42, 0.7)",
    },
    text: {
      primary: "#e6edf6",
      secondary: "#8b98ab",
    },
  },
  typography: {
    fontFamily: "\"Space Grotesk\", \"Segoe UI\", sans-serif",
  },
  shape: {
    borderRadius: 16,
  },
  components: {
    MuiCard: {
      styleOverrides: {
        root: {
          boxShadow: "var(--shadow-1)",
          borderColor: "var(--color-border)",
          "&.project-card": {
            position: "relative",
            overflow: "hidden",
            border: "1px solid var(--color-border)",
            transition: "border-color 200ms ease, box-shadow 200ms ease, transform 200ms ease",
            "--project-border": "rgba(78, 163, 255, 0.6)",
            "--project-glow": "rgba(78, 163, 255, 0.35)",
            "--project-tint": "rgba(78, 163, 255, 0.22)",
            "&::before": {
              content: "\"\"",
              position: "absolute",
              inset: 0,
              borderRadius: "inherit",
              opacity: 0.18,
              background: "linear-gradient(135deg, var(--project-tint), transparent 60%)",
              pointerEvents: "none",
            },
            "&:hover": {
              transform: "translateY(-2px)",
              borderColor: "var(--project-border)",
              boxShadow: "0 16px 40px rgba(6, 10, 16, 0.5), 0 0 18px var(--project-glow)",
            },
          },
          "&.project-card--active": {
            "--project-border": "rgba(85, 211, 139, 0.6)",
            "--project-glow": "rgba(85, 211, 139, 0.35)",
            "--project-tint": "rgba(85, 211, 139, 0.22)",
          },
          "&.project-card--hold": {
            "--project-border": "rgba(245, 163, 81, 0.6)",
            "--project-glow": "rgba(245, 163, 81, 0.35)",
            "--project-tint": "rgba(245, 163, 81, 0.22)",
          },
          "&.project-card--cancelled": {
            "--project-border": "rgba(247, 110, 110, 0.6)",
            "--project-glow": "rgba(247, 110, 110, 0.35)",
            "--project-tint": "rgba(247, 110, 110, 0.22)",
          },
          "&.project-card--draft": {
            "--project-border": "rgba(78, 163, 255, 0.6)",
            "--project-glow": "rgba(78, 163, 255, 0.35)",
            "--project-tint": "rgba(78, 163, 255, 0.22)",
          },
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: "none",
          fontWeight: 600,
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: "none",
        },
      },
    },
  },
});

export function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AppRouter />
    </ThemeProvider>
  );
}
