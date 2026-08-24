"""拔河大對決：零外部套件的本機網站伺服器。"""

from __future__ import annotations

import argparse
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


ROOT = Path(__file__).resolve().parent


class GameHandler(SimpleHTTPRequestHandler):
    """Serve the game and avoid stale files while developing."""

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def end_headers(self) -> None:
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, fmt: str, *args: object) -> None:
        print(f"[網站] {self.address_string()} - {fmt % args}")


def main() -> None:
    parser = argparse.ArgumentParser(description="啟動拔河大對決網站")
    parser.add_argument("--port", type=int, default=8000, help="連接埠（預設：8000）")
    args = parser.parse_args()

    server = ThreadingHTTPServer(("127.0.0.1", args.port), GameHandler)
    print(f"拔河大對決已啟動：http://127.0.0.1:{args.port}")
    print("按 Ctrl+C 關閉網站。")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n網站已關閉。")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
