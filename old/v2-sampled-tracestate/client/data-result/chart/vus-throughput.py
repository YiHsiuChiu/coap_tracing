# plot_throughput_vs_vus.py
# 需求：pandas、matplotlib
# pip install pandas matplotlib

import pandas as pd
import matplotlib.pyplot as plt
from pathlib import Path

# === 檔名（可自行修改） ===
HTTP_CSV = "./vus-throughput-data/http-avg-update.csv"
COAP_CSV = "./vus-throughput-data/coap-avg-update.csv"
COAP_OPT_CSV = "./vus-throughput-data/coap-opt-avg-update.csv"

def load_and_normalize(path: str) -> pd.DataFrame:
    df = pd.read_csv(path)
    df.columns = [c.strip().lower() for c in df.columns]
    # 嘗試抓取欄位：vus 與 throughput（可能叫 iterations_rate/throughput）
    vus_col = next((c for c in df.columns if "vus" in c), None)
    thr_col = next((c for c in df.columns if "rate" in c or "throughput" in c), None)
    if not vus_col or not thr_col:
        raise ValueError(f"無法在 {path} 找到包含 'vus' 與 'rate/throughput' 的欄位，實際欄位：{df.columns.tolist()}")
    out = df[[vus_col, thr_col]].copy()
    out.columns = ["vus", "throughput"]
    return out.sort_values("vus").reset_index(drop=True)

def main():
    base = Path(".")
    http_df = load_and_normalize(base / HTTP_CSV)
    coap_df = load_and_normalize(base / COAP_CSV)
    coap_opt_df = load_and_normalize(base / COAP_OPT_CSV)

    plt.figure(figsize=(8, 6))
    plt.plot(http_df["vus"],     http_df["throughput"], marker="o", label="HTTP")
    plt.plot(coap_df["vus"],     coap_df["throughput"], marker="s", label="CoAP")
    plt.plot(coap_opt_df["vus"], coap_opt_df["throughput"], marker="^", label="CoAP-Opt")

    plt.title("Throughput vs VUs")
    plt.xlabel("Number of VUs")
    plt.ylabel("Throughput (iterations/sec)")
    plt.grid(True)
    plt.legend()
    plt.tight_layout()
    plt.savefig("result/throughput_vs_vus.png", dpi=160)
    plt.show()

if __name__ == "__main__":
    main()
