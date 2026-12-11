export function read_error(status: number | undefined, message: string, token: string | null, onExpired: (old: string | null) => void): string {
    if (status === 401) {
        onExpired(token);
        return "Your session expired. Please log in again.";
    }
    return message;
}
