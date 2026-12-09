import matplotlib.pyplot as plt
import numpy as np

# === RPS (Requests Per Second) ===
rps = np.arange(0, 144, 16)  # 0, 16, 32, 48, 64, 80, 96, 112, 128 (9個點)

# === CPU 使用率數據 ===
# 147.892066	145.789911	143.889309	141.091351	139.095361	137.38774	136.79554	133.679948	129.898006
http = [147.892066, 145.789911, 143.889309, 141.091351, 139.095361, 137.38774, 136.79554, 133.679948, 129.898006]

# 275.781954	274.366994	271.078097	269.020334	267.584534	264.023789	264.008389	263.56211	261.384618
coap = [275.781954, 274.366994, 271.078097, 269.020334, 267.584534, 264.023789, 264.008389, 263.56211, 261.384618]

# 281.141831	279.215782	278.775806	277.970838	277.782424	277.776467	277.496467	277.196467	276.486716
coap_opt = [281.141831, 279.215782, 278.775806, 277.970838, 277.782424, 277.776467, 277.496467, 277.196467, 276.486716]

# === 繪圖設定 ===
plt.figure(figsize=(10, 6))
plt.plot(rps[:len(http)], http, marker='o', label='HTTP', linewidth=2)
plt.plot(rps[:len(coap)], coap, marker='s', label='CoAP', linewidth=2)
plt.plot(rps[:len(coap_opt)], coap_opt, marker='^', label='CoAP-Opt', linewidth=2)

plt.title('throughput vs tracestate size', fontsize=14, weight='bold')
plt.xlabel('tracestate size', fontsize=12)
plt.ylabel('throughput', fontsize=12)
plt.legend()
plt.grid(True, linestyle='--', alpha=0.7)
plt.tight_layout()

# === 顯示圖表 ===
plt.savefig('result/throughput_tracestate_size.png', dpi=300, bbox_inches='tight')
plt.show()
