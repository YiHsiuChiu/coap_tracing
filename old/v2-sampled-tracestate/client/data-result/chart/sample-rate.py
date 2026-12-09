import matplotlib.pyplot as plt
import numpy as np

# === RPS (Requests Per Second) ===
rps = np.arange(0, 1.1, 0.1)

# === CPU 使用率數據 ===
# 147.797199	153.734488	158.795181	164.593079	170.995708	177.693745	185.290967	191.642421	200.091916	208.295043	217.689453
http = [147.797199, 153.734488, 158.795181, 164.593079, 170.995708, 177.693745, 185.290967, 191.642421, 200.091916, 208.295043, 217.689453]

# 275.781954	285.654153	302.071545	314.971212	343.480628	362.948969	371.87713	410.278781	447.975361	472.1778	526.977393
coap = [275.781954, 285.654153, 302.071545, 314.971212, 343.480628, 362.948969, 371.87713, 410.278781, 447.975361, 472.1778, 526.977393]

# 295.238058	302.886673	312.961036	342.666419	370.877896	382.577504	423.684112	438.374011	460.376567	491.076134	554.986006
coap_opt = [295.238058, 302.886673, 312.961036, 342.666419, 370.877896, 382.577504, 423.684112, 438.374011, 460.376567, 491.076134, 554.986006]

# === 繪圖設定 ===
plt.figure(figsize=(10, 6))
plt.plot(rps[:len(http)], http, marker='o', label='HTTP', linewidth=2)
plt.plot(rps[:len(coap)], coap, marker='s', label='CoAP', linewidth=2)
plt.plot(rps[:len(coap_opt)], coap_opt, marker='^', label='CoAP-Opt', linewidth=2)

plt.title('throughput vs sample rate', fontsize=14, weight='bold')
plt.xlabel('sample rate', fontsize=12)
plt.ylabel('throughput', fontsize=12)
plt.legend()
plt.grid(True, linestyle='--', alpha=0.7)
plt.tight_layout()

# === 顯示圖表 ===
plt.savefig('result/throughput_sample_rate.png', dpi=300, bbox_inches='tight')
plt.show()
