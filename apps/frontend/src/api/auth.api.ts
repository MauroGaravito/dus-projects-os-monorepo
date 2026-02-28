import { api } from "./axios";

interface LoginResponse {
  access_token: string;
}

export async function login(email: string, password: string): Promise<string> {
  const response = await api.post<LoginResponse>("/auth/login", { email, password });
  return response.data.access_token;
}
