import matplotlib.pyplot as plt
import numpy as np

# === RPS (Requests Per Second) ===
rps = np.arange(10, 301, 10)  # 從10到300，每次+10

# === CPU 使用率數據 ===
# gateway cpu
http = [10.91, 19.15, 25.81, 32.49, 35.8, 38.44, 43.13, 46.8, 52.28, 53.29, 56.03, 56.33, 57.6, 58.56, 59.95]
coap = [9.3, 18.14, 24.57, 29.8, 34.7, 39.58, 45.66, 46.49, 48.88, 53.7, 55.64, 57.3, 60.1, 60.4, 63.78, 65.47, 67.21, 69.58, 70.61, 72.01, 72.24, 74.47, 75.82, 76.71, 77.28, 76.53, 76.75, 77.31, 77.25, 77.17]
coap_opt = [10.16, 17.94, 25.25, 29.87, 34.71, 40.88, 43.11, 47.97, 48.97, 54.41, 56.19, 59.17, 62.61, 63.2, 64.71, 67.32, 69.66, 71.11, 71.28, 72.85, 73.5, 74.1, 76.65, 77.01, 77.48, 76.79, 76.77, 78.22, 79.12, 79.26]


# device cpu
# http = [10.64, 19.43, 25.15, 32.36, 38.22, 43.3, 50.27, 55.48, 63.87, 66.53,
#         70.13, 72.08, 75.11, 75.64, 76.09]
# coap = [6.5, 11.92, 16.97, 22.57, 27.75, 31.41, 37.22, 40.04, 42.25, 49.74,
#         51.57, 52.3, 57.67, 58.56, 61.09, 62.54, 64.53, 65.72, 67.05, 68.29,
#         70.59, 72.06, 72.87, 74.47, 74.48, 75.59, 75.16, 74.82, 75.47, 76.02]
# coap_opt = [6.56, 11.84, 16.41, 21.04, 25.46, 31.15, 33.98, 40.54, 43, 49.18,
#             50.1, 52.07, 54.81, 56.42, 61.03, 61.85, 62.55, 64.1, 67.05, 67.43,
#             69.15, 69.61, 72.05, 74.16, 73.52, 74.8, 74.46, 75.18, 75.02, 75.79]


# === 繪圖設定 ===
plt.figure(figsize=(10, 6))
plt.plot(rps[:len(http)], http, marker='o', label='HTTP', linewidth=2)
plt.plot(rps[:len(coap)], coap, marker='s', label='CoAP', linewidth=2)
plt.plot(rps[:len(coap_opt)], coap_opt, marker='^', label='CoAP-Opt', linewidth=2)

plt.title('CPU Usage vs RPS', fontsize=14, weight='bold')
plt.xlabel('Requests Per Second (RPS)', fontsize=12)
plt.ylabel('CPU Usage (%)', fontsize=12)
plt.legend()
plt.grid(True, linestyle='--', alpha=0.7)
plt.tight_layout()

# === 顯示圖表 ===
plt.savefig('result/cpu_.png', dpi=300, bbox_inches='tight')
plt.show()
