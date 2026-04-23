export class UserService {
  static async getAllUsers() {
    try {
      const response = await fetch("/api/users");
      if (!response.ok) return [];
      return await response.json();
    } catch (error) {
      console.error("USER_FETCH_FAULT:", error);
      return [];
    }
  }

  static async logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/";
  }

  static async syncProfile(...args: any[]) {
    return;
  }
}
