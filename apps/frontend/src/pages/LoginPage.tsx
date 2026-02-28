import { useState } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Alert, Button, Container, Stack, TextField, Typography } from "@mui/material";
import { login } from "../api/auth.api";
import { getErrorMessage } from "../api/axios";
import { setToken } from "../auth/auth.store";
import { Panel } from "../components/Panel";

export function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!email.trim() || !password) {
      return;
    }
    setLoading(true);
    try {
      const token = await login(email.trim(), password);
      setToken(token);
      setError(null);
      navigate("/projects", { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container maxWidth="sm" sx={{ py: 10 }}>
      <Stack spacing={3}>
        <Stack spacing={1}>
          <Typography variant="h4">DUS Projects OS</Typography>
          <Typography color="text.secondary">System Access</Typography>
        </Stack>

        <Panel>
          <Stack component="form" spacing={2} onSubmit={handleSubmit}>
            {error && <Alert severity="error">{error}</Alert>}
            <TextField
              label="Email"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
            <TextField
              label="Password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
            <Button type="submit" variant="contained" disabled={!email.trim() || !password || loading}>
              {loading ? "Logging in..." : "Login"}
            </Button>
          </Stack>
        </Panel>
      </Stack>
    </Container>
  );
}
