
## 1. paged_attention_v1

## 支持的产品型号

- Metax C500/C550

## 接口原型

```python
def paged_attention_v1(
    out: torch.Tensor,
    query: torch.Tensor,
    key_cache: torch.Tensor,
    value_cache: torch.Tensor,
    num_kv_heads: int,
    scale: float,
    block_tables: torch.Tensor,
    seq_lens: torch.Tensor,
    block_size: int,
    max_seq_len: int,
    alibi_slopes: Optional[torch.Tensor] = None,
    kv_cache_dtype: str = "auto",
    k_scale: torch.Tensor = None,
    v_scale: torch.Tensor = None,
    tp_rank: int = 0,
    blocksparse_local_blocks: int = 0,
    blocksparse_vert_stride: int = 0,
    blocksparse_block_size: int = 0,
    blocksparse_head_sliding_step: int = 0
) -> None
```

## 功能描述

paged_attention_v1算子实现分页注意力机制的第一版本。该算子用于在推理过程中高效计算注意力输出，通过分页内存管理减少内存碎片和提升内存利用率。算子支持多头注意力、组查询注意力(GQA)和多查询注意力(MQA)等不同的注意力配置。

- 计算公式：
  $$
  \text{Attention}(Q, K, V) = \text{softmax}\left(\frac{QK^T}{\sqrt{d_k}} + A\right)V
  $$

  其中：
  - $Q \in \mathbb{R}^{N \times H \times D}$ 是查询张量
  - $K \in \mathbb{R}^{B \times H_k \times D \times S}$ 是分页键缓存
  - $V \in \mathbb{R}^{B \times H_k \times D \times S}$ 是分页值缓存
  - $A$ 是ALiBi位置编码偏置（可选）
  - $d_k$ 是键维度，通常为head_size
  - $N$ 是序列长度，$H$ 是注意力头数，$H_k$ 是键值头数，$D$ 是头维度，$S$ 是块大小，$B$ 是块数

  分页注意力机制通过块表访问：
  $$
  \text{key\_cache}[b, h, d, s] = K[\text{block\_tables}[q, b//S], h, d, b \bmod S]
  $$

  对于GQA配置：
  $$
  H_k = \frac{H}{G}
  $$
  其中$G$是组数。

主要功能包括：
- 基于查询向量和缓存的键值对计算注意力输出
- 支持分页键值缓存，提高内存利用效率
- 支持ALiBi位置编码
- 支持多种数据类型和量化格式
- 支持块稀疏注意力模式

## 参数说明

- **out** (torch.Tensor, 出参): 输出张量，形状为[num_seqs, num_heads, head_size]，存储注意力计算结果
- **query** (torch.Tensor, 入参): 查询张量，形状为[num_seqs, num_heads, head_size]
- **key_cache** (torch.Tensor, 入参): 键缓存，形状为[num_blocks, num_kv_heads, head_size, block_size]
- **value_cache** (torch.Tensor, 入参): 值缓存，形状为[num_blocks, num_kv_heads, head_size, block_size]
- **num_kv_heads** (int, 入参): 键值头数量，用于GQA和MQA配置
- **scale** (float, 入参): 注意力缩放因子，通常为1.0/sqrt(head_size)
- **block_tables** (torch.Tensor, 入参): 块表，形状为[num_seqs, max_num_blocks_per_seq]
- **seq_lens** (torch.Tensor, 入参): 序列长度张量，形状为[num_seqs]
- **block_size** (int, 入参): 每个块的大小
- **max_seq_len** (int, 入参): 最大序列长度
- **alibi_slopes** (Optional[torch.Tensor], 入参): ALiBi位置编码斜率，可选参数
- **kv_cache_dtype** (str, 入参): KV缓存数据类型，支持"auto", "fp8", "fp8_e4m3", "fp8_e5m2"
- **k_scale** (torch.Tensor, 入参): 键缩放因子，用于量化场景
- **v_scale** (torch.Tensor, 入参): 值缩放因子，用于量化场景
- **tp_rank** (int, 入参): 张量并行排名
- **blocksparse_local_blocks** (int, 入参): 块稀疏局部块数
- **blocksparse_vert_stride** (int, 入参): 块稀疏垂直步长
- **blocksparse_block_size** (int, 入参): 块稀疏块大小
- **blocksparse_head_sliding_step** (int, 入参): 块稀疏头滑动步长

## 返回值

无返回值，结果直接写入输出张量out中

## 约束与调用

- 所有输入张量必须位于CUDA设备上
- query和key/value的head_size必须匹配
- num_kv_heads必须能够整除num_heads（用于GQA/MQA）
- block_tables和seq_lens的batch维度必须一致
- 支持的数据类型：float16, bfloat16, float32
- 内存布局要求：输入张量必须是连续存储的

## 调用示例

```python
import torch
import torch.nn.functional as F

device = "cuda"

# 定义参数
num_seqs = 4
num_heads = 32
num_kv_heads = 8  # GQA配置
head_size = 128
block_size = 16
max_seq_len = 2048
num_blocks = 1000

# 创建输入张量
query = torch.randn(num_seqs, num_heads, head_size, dtype=torch.float16, device=device)
key_cache = torch.randn(num_blocks, num_kv_heads, head_size, block_size, dtype=torch.float16, device=device)
value_cache = torch.randn(num_blocks, num_kv_heads, head_size, block_size, dtype=torch.float16, device=device)

# 创建输出张量
out = torch.empty(num_seqs, num_heads, head_size, dtype=torch.float16, device=device)

# 创建元数据
block_tables = torch.randint(0, num_blocks, (num_seqs, max_seq_len // block_size + 1), device=device)
seq_lens = torch.randint(1, max_seq_len, (num_seqs,), device=device)
scale = 1.0 / (head_size ** 0.5)

# 调用paged_attention_v1算子
torch.ops._C.paged_attention_v1(
    out=out,
    query=query,
    key_cache=key_cache,
    value_cache=value_cache,
    num_kv_heads=num_kv_heads,
    scale=scale,
    block_tables=block_tables,
    seq_lens=seq_lens,
    block_size=block_size,
    max_seq_len=max_seq_len
)

print("Paged attention v1 computation completed")
print(f"Output shape: {out.shape}")
```

---

## 2. silu_and_mul

## 支持的产品型号

- Metax C500/C550

## 接口原型

```python
def silu_and_mul(
    result: torch.Tensor,
    input: torch.Tensor
) -> None
```

## 功能描述

silu_and_mul算子实现SwiGLU激活函数，这是Transformer模型中常用的激活函数。算子将输入张量沿最后一个维度分成两部分，对第一部分应用SiLU激活函数，然后与第二部分相乘。

- 计算公式：
  $$
  \text{SiLU}(x) = x \cdot \sigma(x) = x \cdot \frac{1}{1 + e^{-x}}
  $$

  $$
  \text{output} = \text{SiLU}(x_1) \odot x_2
  $$

  其中：
  - $x \in \mathbb{R}^{* \times 2d}$ 是输入张量
  - $x_1 = x[..., :d]$ 是输入的前半部分
  - $x_2 = x[..., d:]$ 是输入的后半部分
  - $\sigma(x)$ 是sigmoid函数
  - $\odot$ 表示逐元素乘法
  - $d$ 是hidden_size维度的1/2

  SwiGLU函数的完整表达式：
  $$
  \text{SwiGLU}(x) = (xW \cdot \sigma(xV))U
  $$
  其中 $x_1 = xW$，$x_2 = xV$，$U$ 是输出投影矩阵。

其中input张量沿最后一个维度被分成x1和x2两部分。

## 参数说明

- **result** (torch.Tensor, 出参): 输出张量，形状与输入张量的前n-1维相同，最后一维是输入的一半
- **input** (torch.Tensor, 入参): 输入张量，形状为[*shape, 2*hidden_size]

## 返回值

无返回值，结果直接写入输出张量result中

## 约束与调用

- 输入张量必须位于CUDA设备上
- 输入张量的最后一个维度必须是偶数
- 支持的数据类型：float16, bfloat16, float32
- 输出张量的最后一个维度是输入张量的一半

## 调用示例

```python
import torch

# 设置设备
device = "cuda"

# 创建输入张量 (batch_size=2, seq_len=4, hidden_size=2048, 其中最后一维包含2个gate)
batch_size = 2
seq_len = 4
hidden_size = 1024  # 实际输入最后一维是 2 * hidden_size
input_tensor = torch.randn(batch_size, seq_len, 2 * hidden_size, dtype=torch.float16, device=device)

# 创建输出张量
output_tensor = torch.empty(batch_size, seq_len, hidden_size, dtype=torch.float16, device=device)

# 调用silu_and_mul算子
torch.ops._C.silu_and_mul(
    result=output_tensor,
    input=input_tensor
)

print("SiLU and Mul computation completed")
print(f"Input shape: {input_tensor.shape}")
print(f"Output shape: {output_tensor.shape}")
```

---

## 3. rms_norm

## 支持的产品型号

- Metax C500/C550

## 接口原型

```python
def rms_norm(
    result: torch.Tensor,
    input: torch.Tensor,
    weight: torch.Tensor,
    epsilon: float
) -> None
```

## 功能描述

rms_norm算子实现均方根归一化(Root Mean Square Normalization)，这是大模型中常用的归一化技术。与LayerNorm相比，RMSNorm去掉了中心化（减去均值）的步骤，只保留缩放操作，从而提高了计算效率。

- 计算公式：
  $$
  \text{RMS}(x) = \sqrt{\frac{1}{n}\sum_{i=1}^{n}x_i^2 + \epsilon}
  $$

  $$
  \text{output} = \frac{x}{\text{RMS}(x)} \odot w
  $$

  其中：
  - $x \in \mathbb{R}^{* \times d}$ 是输入张量
  - $w \in \mathbb{R}^{d}$ 是权重张量
  - $d$ 是归一化维度的大小
  - $n$ 是归一化维度中的元素数量
  - $\epsilon$ 是数值稳定性参数
  - $\odot$ 表示逐元素乘法

  与LayerNorm的对比：
  - LayerNorm: $\text{LN}(x) = \gamma \odot \frac{x - \mu}{\sigma} + \beta$
  - RMSNorm: $\text{RMSN}(x) = \frac{x}{\text{RMS}(x)} \odot w$

## 参数说明

- **result** (torch.Tensor, 出参): 输出张量，形状与输入张量相同
- **input** (torch.Tensor, 入参): 输入张量，任意形状
- **weight** (torch.Tensor, 入参): 权重张量，形状为归一化的维度（通常是最后一个维度）
- **epsilon** (float, 入参): 数值稳定性参数，通常设为很小的正值如1e-6

## 返回值

无返回值，结果直接写入输出张量result中

## 约束与调用

- 所有张量必须位于CUDA设备上
- weight的形状必须与input的归一化维度匹配
- 支持的数据类型：float16, bfloat16, float32
- epsilon必须为正数

## 调用示例

```python
import torch

# 设置设备
device = "cuda"

# 创建输入张量
hidden_size = 768
batch_size = 8
input_tensor = torch.randn(batch_size, hidden_size, dtype=torch.float16, device=device)

# 创建权重张量
weight = torch.randn(hidden_size, dtype=torch.float16, device=device)

# 创建输出张量
output_tensor = torch.empty_like(input_tensor)

# 设置RMS Norm参数
epsilon = 1e-6

# 调用rms_norm算子
torch.ops._C.rms_norm(
    result=output_tensor,
    input=input_tensor,
    weight=weight,
    epsilon=epsilon
)

print("RMS Norm computation completed")
print(f"Input shape: {input_tensor.shape}")
print(f"Output shape: {output_tensor.shape}")
```

---

## 4. fused_add_rms_norm

## 支持的产品型号

- Metax C500/C550

## 接口原型

```python
def fused_add_rms_norm(
    input: torch.Tensor,
    residual: torch.Tensor,
    weight: torch.Tensor,
    epsilon: float
) -> None
```

## 功能描述

fused_add_rms_norm算子实现了加法与RMS归一化的融合操作。该算子首先将residual加到input上，然后对结果进行RMS归一化。这种融合操作减少了内存访问次数，提高了计算效率，常用于Transformer模型的前馈网络层。

- 计算公式：
  $$
  x' = x + r
  $$

  $$
  \text{RMS}(x') = \sqrt{\frac{1}{n}\sum_{i=1}^{n}{x'}_i^2 + \epsilon}
  $$

  $$
  \text{output} = \frac{x'}{\text{RMS}(x')} \odot w
  $$

  其中：
  - $x \in \mathbb{R}^{* \times d}$ 是输入张量
  - $r \in \mathbb{R}^{* \times d}$ 是残差张量
  - $x' = x + r$ 是加法后的中间结果
  - $w \in \mathbb{R}^{d}$ 是权重张量
  - $d$ 是归一化维度的大小
  - $n$ 是归一化维度中的元素数量
  - $\epsilon$ 是数值稳定性参数
  - $\odot$ 表示逐元素乘法

  融合操作的单步表达式：
  $$
  \text{FusedAddRMSNorm}(x, r, w) = \text{RMSNorm}(x + r, w)
  $$

## 参数说明

- **input** (torch.Tensor, 入参/出参): 输入张量，计算完成后会被归一化结果覆盖
- **residual** (torch.Tensor, 入参/出参): 残差张量，计算完成后会被加到input上
- **weight** (torch.Tensor, 入参): 权重张量，形状为归一化的维度
- **epsilon** (float, 入参): 数值稳定性参数，通常设为很小的正值如1e-6

## 返回值

无返回值，计算结果直接写入input张量中，residual张量也会被更新

## 约束与调用

- 所有张量必须位于CUDA设备上
- input和residual的形状必须完全相同
- weight的形状必须与归一化维度匹配
- 支持的数据类型：float16, bfloat16, float32
- epsilon必须为正数

## 调用示例

```python
import torch

# 设置设备
device = "cuda"

# 创建张量
hidden_size = 768
batch_size = 8
input_tensor = torch.randn(batch_size, hidden_size, dtype=torch.float16, device=device)
residual_tensor = torch.randn(batch_size, hidden_size, dtype=torch.float16, device=device)
weight = torch.randn(hidden_size, dtype=torch.float16, device=device)

# 设置参数
epsilon = 1e-6

# 调用fused_add_rms_norm算子
torch.ops._C.fused_add_rms_norm(
    input=input_tensor,
    residual=residual_tensor,
    weight=weight,
    epsilon=epsilon
)

print("Fused Add RMS Norm computation completed")
print(f"Input tensor after normalization: {input_tensor.shape}")
print(f"Residual tensor after addition: {residual_tensor.shape}")
```

---

## 5. rotary_embedding

## 支持的产品型号

- Metax C500/C550

## 接口原型

```python
def rotary_embedding(
    positions: torch.Tensor,
    query: torch.Tensor,
    key: Optional[torch.Tensor],
    head_size: int,
    cos_sin_cache: torch.Tensor,
    is_neox: bool
) -> None
```

## 功能描述

rotary_embedding算子实现旋转位置编码(Rotary Positional Embedding, RoPE)。RoPE是一种相对位置编码方法，通过旋转查询和键向量来注入位置信息，在大语言模型中广泛使用。

- 计算公式：
  $$
  \Theta = \{\theta_i = 10000^{-2(i-1)/d}, i \in [1, 2, ..., d/2]\}
  $$

  对于位置$m$，旋转矩阵为：
  $$
  R_{\Theta,m} =
  \begin{pmatrix}
  \cos(m\theta_1) & -\sin(m\theta_1) & \cdots & \cos(m\theta_{d/2}) & -\sin(m\theta_{d/2}) \\
  \sin(m\theta_1) & \cos(m\theta_1) & \cdots & \sin(m\theta_{d/2}) & \cos(m\theta_{d/2})
  \end{pmatrix}
  $$

  RoPE变换：
  $$
  \text{RoPE}(x_m, m) = x_m R_{\Theta,m}
  $$

  其中：
  - $x_m \in \mathbb{R}^{d}$ 是位置$m$的向量
  - $d$ 是向量维度
  - $m$ 是位置索引

  GPT-NeoX风格 (is_neox=True)：
  $$
  q'_m = \text{RoPE}(q_m, m)
  $$
  $$
  k'_m = \text{RoPE}(k_m, m)
  $$

  GPT-J风格 (is_neox=False)：
  $$
  q'_m = \text{RoPE}(q_m, m)
  $$
  $$
  k'_m = \text{RoPE}(k_m, m)
  $$

  分离的复数形式：
  $$
  \text{RoPE}(x_m, m) = [x_{m,2i}\cos(m\theta_i) - x_{m,2i+1}\sin(m\theta_i), x_{m,2i}\sin(m\theta_i) + x_{m,2i+1}\cos(m\theta_i)]_{i=1}^{d/2}
  $$

算子支持两种风格：
- GPT-NeoX风格：is_neox=True
- GPT-J风格：is_neox=False

## 参数说明

- **positions** (torch.Tensor, 入参): 位置张量，形状为[num_tokens]，包含每个token的位置ID
- **query** (torch.Tensor, 入参/出参): 查询张量，形状为[num_tokens, num_heads, head_size]，会被就地修改
- **key** (Optional[torch.Tensor], 入参/出参): 键张量，形状为[num_tokens, num_heads, head_size]，可选参数，会被就地修改
- **head_size** (int, 入参): 注意力头的维度大小
- **cos_sin_cache** (torch.Tensor, 入参): 预计算的cos和sin缓存，形状为[max_rotary_position, rot_dim]，其中rot_dim <= head_size
- **is_neox** (bool, 入参): 布尔标志，True表示使用GPT-NeoX风格，False表示使用GPT-J风格

## 返回值

无返回值，旋转位置编码结果直接写入query和key张量中

## 约束与调用

- 所有张量必须位于CUDA设备上
- head_size必须是偶数
- cos_sin_cache的维度必须与head_size匹配
- positions的值必须在cos_sin_cache的有效范围内
- 支持的数据类型：float16, bfloat16, float32

## 调用示例

```python
import torch
import math

# 设置设备
device = "cuda"

# 定义参数
num_tokens = 64
num_heads = 32
head_size = 128
max_seq_len = 2048

# 创建位置张量
positions = torch.randint(0, max_seq_len, (num_tokens,), device=device)

# 创建查询和键张量
query = torch.randn(num_tokens, num_heads, head_size, dtype=torch.float16, device=device)
key = torch.randn(num_tokens, num_heads, head_size, dtype=torch.float16, device=device)

# 预计算cos和sin缓存
rot_dim = head_size
inv_freq = 1.0 / (10000 ** (torch.arange(0, rot_dim, 2).float() / rot_dim))
t = torch.arange(max_seq_len, device=device).float()
freqs = torch.einsum("i,j->ij", t, inv_freq)
cos_sin_cache = torch.cat([torch.cos(freqs), torch.sin(freqs)], dim=-1)

# 调用rotary_embedding算子 (GPT-NeoX风格)
torch.ops._C.rotary_embedding(
    positions=positions,
    query=query,
    key=key,
    head_size=head_size,
    cos_sin_cache=cos_sin_cache,
    is_neox=True
)

print("Rotary embedding computation completed")
print(f"Query shape: {query.shape}")
print(f"Key shape: {key.shape}")
```

---

## 6. gelu_and_mul

## 支持的产品型号

- Metax C500/C550

## 接口原型

```python
def gelu_and_mul(
    out: torch.Tensor,
    input: torch.Tensor
) -> None
```

## 功能描述

gelu_and_mul算子实现GeGLU激活函数（Gaussian Error Linear Unit + Multiplication），这是基于门控的激活函数，常用于前馈网络中。算子将输入张量沿最后一个维度分成两部分，对第一部分应用GELU激活函数，然后与第二部分相乘。

- 计算公式：
  GELU函数的精确形式：
  $$
  \text{GELU}(x) = x \cdot \Phi(x) = x \cdot \frac{1}{2}\left[1 + \text{erf}\left(\frac{x}{\sqrt{2}}\right)\right]
  $$

  其中$\Phi(x)$是标准正态分布的累积分布函数，$\text{erf}(\cdot)$是误差函数。

  GeGLU激活函数：
  $$
  \text{output} = \text{GELU}(x_1) \odot x_2
  $$

  其中：
  - $x \in \mathbb{R}^{* \times 2d}$ 是输入张量
  - $x_1 = x[..., :d]$ 是输入的前半部分
  - $x_2 = x[..., d:]$ 是输入的后半部分
  - $\odot$ 表示逐元素乘法
  - $d$ 是hidden_size维度的1/2

  GELU的近似形式（tanh近似）：
  $$
  \text{GELU}(x) \approx 0.5x\left[1 + \tanh\left(\sqrt{\frac{2}{\pi}}\left(x + 0.044715x^3\right)\right)\right]
  $$

  GeGLU函数的完整表达式：
  $$
  \text{GeGLU}(x) = \text{GELU}(xW) \odot (xV)
  $$
  其中 $x_1 = xW$，$x_2 = xV$，$W$ 和 $V$ 是线性投影矩阵。

其中input张量沿最后一个维度被分成x1和x2两部分。

## 参数说明

- **out** (torch.Tensor, 出参): 输出张量，形状与输入张量的前n-1维相同，最后一维是输入的一半
- **input** (torch.Tensor, 入参): 输入张量，形状为[*shape, 2*hidden_size]

## 返回值

无返回值，结果直接写入输出张量out中

## 约束与调用

- 所有张量必须位于CUDA设备上
- 输入张量的最后一个维度必须是偶数
- 支持的数据类型：float16, bfloat16, float32
- 输出张量的最后一个维度是输入张量的一半

## 调用示例

```python
import torch

# 设置设备
device = "cuda"

# 创建输入张量
batch_size = 4
seq_len = 16
hidden_size = 2048  # 实际输入最后一维是 2 * hidden_size
input_tensor = torch.randn(batch_size, seq_len, 2 * hidden_size, dtype=torch.float16, device=device)

# 创建输出张量
output_tensor = torch.empty(batch_size, seq_len, hidden_size, dtype=torch.float16, device=device)

# 调用gelu_and_mul算子
torch.ops._C.gelu_and_mul(
    out=output_tensor,
    input=input_tensor
)

print("GeLU and Mul computation completed")
print(f"Input shape: {input_tensor.shape}")
print(f"Output shape: {output_tensor.shape}")
```

---

## 7. awq_gemm

## 支持的产品型号

- Metax C500/C550

## 接口原型

```python
def awq_gemm(
    _in_feats: torch.Tensor,
    _kernel: torch.Tensor,
    _scaling_factors: torch.Tensor,
    _zeros: torch.Tensor,
    split_k_iters: int
) -> torch.Tensor
```

## 功能描述

awq_gemm算子实现AWQ(Activation-aware Weight Quantization)量化矩阵乘法。AWQ是一种高效的4位权重量化方法，该算子执行量化权重与激活值的矩阵乘法运算，用于推理加速。

- AWQ量化矩阵乘法公式：
  权重反量化：
  $$
  W_{ij} = (Q_{ij} - Z_{ij}) \cdot S_{ij}
  $$

  矩阵乘法：
  $$
  Y = X \cdot W
  $$

  其中：
  - $X \in \mathbb{R}^{M \times K}$ 是输入特征张量
  - $Q \in \mathbb{Z}^{K \times N}$ 是量化权重张量
  - $S \in \mathbb{R}^{K \times N}$ 是缩放因子张量
  - $Z \in \mathbb{Z}^{K \times N}$ 是零点张量
  - $Y \in \mathbb{R}^{M \times N}$ 是输出张量

  分组量化：
  对于组大小 $G$：
  $$
  W_{ij} = (Q_{ij} - Z_{\lfloor i/G \rfloor, j}) \cdot S_{\lfloor i/G \rfloor, j}
  $$

  4位量化范围：
  $$
  Q_{ij} \in \{0, 1, 2, ..., 15\} \quad \text{(无符号4位)}
  $$

  或：
  $$
  Q_{ij} \in \{-8, -7, ..., 7\} \quad \text{(有符号4位)}
  $$

  量化误差分析：
  $$
  \epsilon = \|W - \hat{W}\|_F = \sqrt{\sum_{i,j}(W_{ij} - (Q_{ij} - Z_{ij}) \cdot S_{ij})^2}
  $$

  其中 $\hat{W}$ 是反量化后的权重近似值。

算子特点：
- 支持4位量化权重
- 集成反量化过程
- 支持分组量化
- 高度的内存访问优化

## 参数说明

- **_in_feats** (torch.Tensor, 入参): 输入特征张量，形状为[M, K]
- **_kernel** (torch.Tensor, 入参): 量化权重张量，形状为[K // group_size, N]
- **_scaling_factors** (torch.Tensor, 入参): 缩放因子张量，形状为[K // group_size, N]
- **_zeros** (torch.Tensor, 入参): 零点张量，形状为[K // group_size, N]
- **split_k_iters** (int, 入参): K维度分割迭代次数，用于优化计算

## 返回值

torch.Tensor: 输出张量，形状为[M, N]

## 约束与调用

- 所有张量必须位于CUDA设备上
- 支持的数据类型：输入为float16/bfloat16，权重为int4/int8
- 输入张量的K维度必须与权重的K维度匹配
- 缩放因子和零点张量的形状必须与权重张量匹配
- split_k_iters必须为正整数

## 调用示例

```python
import torch

# 设置设备
device = "cuda"

# 定义矩阵维度
M = 64  # batch size
K = 512  # input features
N = 1024  # output features
group_size = 128

# 创建输入特征张量
input_feats = torch.randn(M, K, dtype=torch.float16, device=device)

# 创建量化权重和相关参数
kernel = torch.randint(0, 16, (K // group_size, N), dtype=torch.uint8, device=device)  # 4-bit weights
scaling_factors = torch.randn(K // group_size, N, dtype=torch.float16, device=device)
zeros = torch.randint(0, 16, (K // group_size, N), dtype=torch.uint8, device=device)

# 调用awq_gemm算子
split_k_iters = 1
output = torch.ops._C.awq_gemm(
    _in_feats=input_feats,
    _kernel=kernel,
    _scaling_factors=scaling_factors,
    _zeros=zeros,
    split_k_iters=split_k_iters
)

print("AWQ GEMM computation completed")
print(f"Input shape: {input_feats.shape}")
print(f"Output shape: {output.shape}")
```

---

## 8. gptq_gemm

## 支持的产品型号

- Metax C500/C550

## 接口原型

```python
def gptq_gemm(
    a: torch.Tensor,
    b_q_weight: torch.Tensor,
    b_gptq_qzeros: torch.Tensor,
    b_gptq_scales: torch.Tensor,
    b_g_idx: torch.Tensor,
    use_exllama: bool,
    bit: int
) -> torch.Tensor
```

## 功能描述

gptq_gemm算子实现GPTQ量化矩阵乘法。GPTQ是一种基于梯度的后训练量化方法，该算子执行GPTQ格式量化权重与激活值的矩阵乘法运算。

- GPTQ量化矩阵乘法公式：
  GPTQ权重组引重排：
  $$
  W_{\text{reordered}}[g, i] = W[g_{\text{idx}}, i]
  $$

  权重反量化：
  $$
  W_{ij} = \frac{(Q_{ij} \oplus Z_{ij}) \cdot S_{ij}}{2^{n-1}}
  $$

  矩阵乘法：
  $$
  Y = X \cdot W_{\text{reordered}}
  $$

  其中：
  - $X \in \mathbb{R}^{M \times K}$ 是输入激活张量
  - $Q \in \mathbb{Z}^{K \times N}$ 是GPTQ量化权重
  - $S \in \mathbb{R}^{K \times N}$ 是缩放因子
  - $Z \in \mathbb{Z}^{K \times N}$ 是量化零点
  - $g_{\text{idx}}$ 是权重组索引
  - $n$ 是量化位数
  - $\oplus$ 表示异或操作（用于某些GPTQ编码格式）

  GPTQ优化目标：
  $$
  \min_Q \sum_{x \in \mathcal{D}} \|Ax - BQ(x)\|_2^2
  $$

  其中：
  - $\mathcal{D}$ 是校准数据集
  - $A$ 是原始权重矩阵
  - $B$ 是反量化矩阵
  - $Q(x)$ 是量化操作

  量化误差约束：
  $$
  \|A - \hat{A}\|_F \leq \epsilon
  $$

  其中 $\hat{A}$ 是量化后的权重近似值。

算子特点：
- 支持2-8位量化权重
- 支持GPTQ格式的特殊编码
- 支持exllama优化模式
- 支持权重组索引

## 参数说明

- **a** (torch.Tensor, 入参): 输入激活张量，形状为[M, K]
- **b_q_weight** (torch.Tensor, 入参): GPTQ量化权重张量
- **b_gptq_qzeros** (torch.Tensor, 入参): GPTQ量化零点张量
- **b_gptq_scales** (torch.Tensor, 入参): GPTQ量化缩放因子张量
- **b_g_idx** (torch.Tensor, 入参): 权重组索引张量
- **use_exllama** (bool, 入参): 是否使用exllama优化模式
- **bit** (int, 入参): 量化位数，通常为2, 3, 4, 8

## 返回值

torch.Tensor: 输出张量，形状为[M, N]

## 约束与调用

- 所有张量必须位于CUDA设备上
- 支持的数据类型：输入为float16/bfloat16，权重为int量化格式
- bit参数必须是2, 3, 4, 或8
- 各量化张量的形状必须匹配GPTQ格式要求

## 调用示例

```python
import torch

# 设置设备
device = "cuda"

# 定义矩阵维度
M = 32  # batch size
K = 256  # input features
N = 512  # output features

# 创建输入张量
input_a = torch.randn(M, K, dtype=torch.float16, device=device)

# 创建GPTQ量化参数（这些通常来自预量化模型）
b_q_weight = torch.randint(0, 16, (K * N // 2,), dtype=torch.uint8, device=device)  # 4-bit packed weights
b_gptq_qzeros = torch.randint(0, 16, (N // 2,), dtype=torch.uint8, device=device)
b_gptq_scales = torch.randn(N, dtype=torch.float16, device=device)
b_g_idx = torch.randint(0, K // 32, (K,), dtype=torch.int32, device=device)

# 调用gptq_gemm算子
use_exllama = False
bit = 4
output = torch.ops._C.gptq_gemm(
    a=input_a,
    b_q_weight=b_q_weight,
    b_gptq_qzeros=b_gptq_qzeros,
    b_gptq_scales=b_gptq_scales,
    b_g_idx=b_g_idx,
    use_exllama=use_exllama,
    bit=bit
)

print("GPTQ GEMM computation completed")
print(f"Input shape: {input_a.shape}")
print(f"Output shape: {output.shape}")
```

---

## 9. cutlass_scaled_mm

## 支持的产品型号

- Metax C500/C550

## 接口原型

```python
def cutlass_scaled_mm(
    out: torch.Tensor,
    a: torch.Tensor,
    b: torch.Tensor,
    a_scales: torch.Tensor,
    b_scales: torch.Tensor,
    bias: Optional[torch.Tensor] = None
) -> None
```

## 功能描述

cutlass_scaled_mm算子实现缩放矩阵乘法，基于NVIDIA CUTLASS库优化。该算子支持量化矩阵的高效乘法运算，通过缩放因子实现对量化张量的精确计算。

算子特点：
- 基于CUTLASS高性能实现
- 支持多种量化格式
- 支持可选偏置项
- 优化的内存访问模式

## 参数说明

- **out** (torch.Tensor, 出参): 输出张量，形状为[M, N]
- **a** (torch.Tensor, 入参): 左矩阵，形状为[M, K]
- **b** (torch.Tensor, 入参): 右矩阵，形状为[K, N]
- **a_scales** (torch.Tensor, 入参): 矩阵a的缩放因子
- **b_scales** (torch.Tensor, 入参): 矩阵b的缩放因子
- **bias** (Optional[torch.Tensor], 入参): 可选偏置张量，形状为[N]

## 返回值

无返回值，结果直接写入输出张量out中

## 约束与调用

- 所有张量必须位于CUDA设备上
- 矩阵维度必须满足矩阵乘法要求
- 缩放因子的形状必须与相应的矩阵匹配
- 支持的数据类型：float16, bfloat16, int8量化格式
- bias张量如果提供，其形状必须与输出张量的最后一维匹配

## 调用示例

```python
import torch

# 设置设备
device = "cuda"

# 定义矩阵维度
M = 64  # batch size
K = 128  # shared dimension
N = 256  # output dimension

# 创建输入矩阵
a = torch.randn(M, K, dtype=torch.float16, device=device)
b = torch.randn(K, N, dtype=torch.float16, device=device)

# 创建缩放因子
a_scales = torch.ones(1, dtype=torch.float16, device=device)
b_scales = torch.ones(1, dtype=torch.float16, device=device)

# 创建可选偏置
bias = torch.randn(N, dtype=torch.float16, device=device)

# 创建输出张量
out = torch.empty(M, N, dtype=torch.float16, device=device)

# 调用cutlass_scaled_mm算子
torch.ops._C.cutlass_scaled_mm(
    out=out,
    a=a,
    b=b,
    a_scales=a_scales,
    b_scales=b_scales,
    bias=bias
)

print("CUTLASS Scaled MM computation completed")
print(f"Matrix A shape: {a.shape}")
print(f"Matrix B shape: {b.shape}")
print(f"Output shape: {out.shape}")
```

---

## 10. static_scaled_fp8_quant

## 支持的产品型号

- Metax C500/C550

## 接口原型

```python
def static_scaled_fp8_quant(
    out: torch.Tensor,
    input: torch.Tensor,
    scale: torch.Tensor
) -> None
```

## 功能描述

static_scaled_fp8_quant算子实现静态缩放FP8量化。该算子将输入张量量化为FP8格式，使用静态的缩放因子，适用于推理时的权重量化。

- 量化公式：
  $$
  q = \text{clamp}\left(\text{round}\left(\frac{x}{s}\right), q_{\min}, q_{\max}\right)
  $$

  其中：
  - $x \in \mathbb{R}^{*}$ 是输入张量
  - $q \in \mathbb{Z}^{*}$ 是量化后的整数张量
  - $s$ 是静态缩放因子
  - $q_{\min}$ 和 $q_{\max}$ 是FP8格式的最小和最大量化值
  - $\text{clamp}(\cdot)$ 是截断函数，将值限制在指定范围内

  对于FP8 E4M3格式：
  - 指数位：4位
  - 尾数位：3位
  - 最大值：$q_{\max} = 448$
  - 最小值：$q_{\min} = -448$

  反量化公式：
  $$
  \hat{x} = q \cdot s
  $$

  量化误差：
  $$
  \epsilon = |x - \hat{x}| = |x - q \cdot s|
  $$

  其中$\hat{x}$是反量化后的近似值。

## 参数说明

- **out** (torch.Tensor, 出参): 输出量化张量，形状与输入相同，数据类型为FP8
- **input** (torch.Tensor, 入参): 输入张量，任意形状，数据类型通常为float16或bfloat16
- **scale** (torch.Tensor, 入参): 缩放因子张量，标量或与输入兼容的形状

## 返回值

无返回值，量化结果直接写入输出张量out中

## 约束与调用

- 所有张量必须位于CUDA设备上
- scale必须为正数
- 支持的输入数据类型：float16, bfloat16, float32
- 输出数据类型：FP8 (e4m3fn 或 e5m2)
- 缩放因子决定了量化的精度和范围

## 调用示例

```python
import torch

# 设置设备
device = "cuda"

# 创建输入张量
input_tensor = torch.randn(1024, 512, dtype=torch.float16, device=device)

# 创建缩放因子
scale = torch.tensor(0.01, dtype=torch.float16, device=device)

# 创建输出张量
output_tensor = torch.empty_like(input_tensor, dtype=torch.float8_e4m3fn)

# 调用static_scaled_fp8_quant算子
torch.ops._C.static_scaled_fp8_quant(
    out=output_tensor,
    input=input_tensor,
    scale=scale
)

print("Static Scaled FP8 Quantization completed")
print(f"Input shape: {input_tensor.shape}, dtype: {input_tensor.dtype}")
print(f"Output shape: {output_tensor.shape}, dtype: {output_tensor.dtype}")
print(f"Scale factor: {scale.item()}")

---

## 11. reshape_and_cache

## 支持的产品型号

- Metax C500/C550

## 接口原型

```python
def reshape_and_cache(
    key: torch.Tensor,
    value: torch.Tensor,
    key_cache: torch.Tensor,
    value_cache: torch.Tensor,
    slot_mapping: torch.Tensor,
    kv_cache_dtype: str,
    k_scale: torch.Tensor = None,
    v_scale: torch.Tensor = None
) -> None
```

## 功能描述

reshape_and_cache算子实现键值缓存的形状重塑和存储。该算子将新的键值对重塑并存储到分页缓存中的指定位置，是vLLM分页注意力系统的核心组件。

- 重塑和存储公式：
  对于每个token $t$ 和槽位 $s_t = \text{slot\_mapping}[t]$：
  $$
  b_t = \left\lfloor \frac{s_t}{S} \right\rfloor, \quad o_t = s_t \bmod S
  $$

  其中：
  - $s_t$ 是token $t$ 的槽位位置
  - $b_t$ 是对应的块索引
  - $o_t$ 是块内偏移
  - $S$ 是块大小

  键缓存更新：
  $$
  \text{keycache}[b_t, h, d, o_t] = \text{key}[t, h, d]
  $$

  值缓存更新：
  $$
  \text{valuecache}[b_t, h, d, o_t] = \text{value}[t, h, d]
  $$

  其中：
  - $\text{key} \in \mathbb{R}^{T \times H_k \times D}$ 是输入键张量
  - $\text{value} \in \mathbb{R}^{T \times H_k \times D}$ 是输入值张量
  - $\text{keycache} \in \mathbb{R}^{B \times H_k \times D \times S}$ 是键缓存
  - $\text{valuecache} \in \mathbb{R}^{B \times H_k \times D \times S}$ 是值缓存
  - $T$ 是token数量，$H_k$ 是键值头数，$D$ 是头维度，$B$ 是块数，$S$ 是块大小

  对于FP8量化存储：
  $$
  q_k = \text{QuantizeFP8}(\text{keycache}, s_k), \quad q_v = \text{QuantizeFP8}(\text{valuecache}, s_v)
  $$

  其中 $s_k$ 和 $s_v$ 分别是键和值的缩放因子。

主要功能：
- 将输入的键值张量重塑为适合缓存存储的形状
- 根据slot_mapping将键值对存储到缓存的正确位置
- 支持多种数据类型和量化格式
- 支持动态的缓存管理

## 参数说明

- **key** (torch.Tensor, 入参): 键张量，形状为[num_tokens, num_kv_heads, head_size]
- **value** (torch.Tensor, 入参): 值张量，形状为[num_tokens, num_kv_heads, head_size]
- **key_cache** (torch.Tensor, 出参): 键缓存，形状为[num_blocks, num_kv_heads, head_size, block_size]
- **value_cache** (torch.Tensor, 出参): 值缓存，形状为[num_blocks, num_kv_heads, head_size, block_size]
- **slot_mapping** (torch.Tensor, 入参): 槽位映射，形状为[num_tokens]，指定每个token存储在缓存的哪个位置
- **kv_cache_dtype** (str, 入参): KV缓存数据类型，支持"auto", "fp8", "fp8_e4m3", "fp8_e5m2"
- **k_scale** (torch.Tensor, 入参): 键缩放因子，用于FP8量化
- **v_scale** (torch.Tensor, 入参): 值缩放因子，用于FP8量化

## 返回值

无返回值，键值对直接存储到缓存中

## 约束与调用

- 所有张量必须位于CUDA设备上
- slot_mapping的值必须在有效的缓存块范围内
- key和value的token数量必须与slot_mapping的长度一致
- 缓存张量必须有足够的存储空间
- 支持的数据类型：float16, bfloat16, fp8量化格式

## 调用示例

```python
import torch

# 设置设备
device = "cuda"

# 定义参数
num_tokens = 16
num_kv_heads = 8
head_size = 128
block_size = 16
num_blocks = 100

# 创建新的键值对
new_keys = torch.randn(num_tokens, num_kv_heads, head_size, dtype=torch.float16, device=device)
new_values = torch.randn(num_tokens, num_kv_heads, head_size, dtype=torch.float16, device=device)

# 创建缓存
key_cache = torch.zeros(num_blocks, num_kv_heads, head_size, block_size, dtype=torch.float16, device=device)
value_cache = torch.zeros(num_blocks, num_kv_heads, head_size, block_size, dtype=torch.float16, device=device)

# 创建槽位映射（指定存储位置）
slot_mapping = torch.randint(0, num_blocks * block_size, (num_tokens,), device=device)

# 调用reshape_and_cache算子
torch.ops._C.reshape_and_cache(
    key=new_keys,
    value=new_values,
    key_cache=key_cache,
    value_cache=value_cache,
    slot_mapping=slot_mapping,
    kv_cache_dtype="auto"
)

print("Reshape and cache operation completed")
print(f"Stored {num_tokens} tokens in cache")
print(f"Key cache shape: {key_cache.shape}")
print(f"Value cache shape: {value_cache.shape}")
```

---

## 12. swap_blocks

## 支持的产品型号

- Metax C500/C550

## 接口原型

```python
def swap_blocks(
    src: torch.Tensor,
    dst: torch.Tensor,
    block_mapping: torch.Tensor
) -> None
```

## 功能描述

swap_blocks算子实现内存块的高效交换。该算子用于在CPU和GPU之间或者GPU内部的不同内存区域之间交换数据块，是vLLM内存管理系统的重要组成部分。

- 块交换公式：
  对于每个块索引 $i$，根据映射 $M[i] = [s_i, t_i]$：
  $$
  \text{dst}[t_i, :] = \text{src}[s_i, :]
  $$

  其中：
  - $s_i$ 是源块索引
  - $t_i$ 是目标块索引
  - $\text{src} \in \mathbb{R}^{N \times D}$ 是源张量
  - $\text{dst} \in \mathbb{R}^{N \times D}$ 是目标张量
  - $N$ 是块数量，$D$ 是块维度

  完整的交换操作：
  $$
  \forall i \in \{0, 1, ..., N-1\}: \quad \text{dst}[M[i, 1], :] \leftarrow \text{src}[M[i, 0], :]
  $$

  交换操作的数学性质：
  - 如果 $M$ 是置换矩阵，则交换是可逆的
  - 交换操作保持数据的完整性：$\sum_{i,j} \text{src}[i,j] = \sum_{i,j} \text{dst}[i,j]$

  对于双向交换（swap操作）：
  $$
  \text{dst}[s_i, :] \leftarrow \text{src}[t_i, :], \quad \text{dst}[t_i, :] \leftarrow \text{src}[s_i, :]
  $$

  内存访问模式优化：
  $$
  \text{bandwidthUtilization} = \frac{\text{actualTransfer}}{\text{theoreticalBandwidth}} = \frac{N \times D \times \text{sizeof(datatype)}}{\text{transferTime}}
  $$

主要功能：
- 高效的块级内存交换
- 支持GPU-GPU和GPU-CPU交换
- 优化的内存访问模式
- 支持动态的块映射

## 参数说明

- **src** (torch.Tensor, 入参): 源张量，形状为[num_blocks, block_shape]，包含要交换的数据块
- **dst** (torch.Tensor, 出参): 目标张量，形状与src相同，接收交换后的数据
- **block_mapping** (torch.Tensor, 入参): 块映射张量，形状为[num_blocks, 2]，每行包含[source_idx, target_idx]

## 返回值

无返回值，数据直接交换到目标张量中

## 约束与调用

- 所有张量必须位于CUDA设备上
- src和dst的形状必须完全相同
- block_mapping的索引值必须在有效范围内
- 支持的数据类型：float16, bfloat16, float32, int8等

## 调用示例

```python
import torch

# 设置设备
device = "cuda"

# 定义参数
num_blocks = 64
block_size = 16
hidden_size = 768

# 创建源和目标张量
src_blocks = torch.randn(num_blocks, block_size, hidden_size, dtype=torch.float16, device=device)
dst_blocks = torch.zeros_like(src_blocks)

# 创建块映射（定义交换关系）
# 每行[source_idx, target_idx]表示将源的第source_idx块交换到目标的target_idx位置
block_mapping = torch.stack([
    torch.arange(num_blocks, device=device),
    torch.randperm(num_blocks, device=device)
], dim=1)

# 调用swap_blocks算子
torch.ops._C.swap_blocks(
    src=src_blocks,
    dst=dst_blocks,
    block_mapping=block_mapping
)

print("Block swap operation completed")
print(f"Swapped {num_blocks} blocks")
print(f"Source blocks shape: {src_blocks.shape}")
print(f"Destination blocks shape: {dst_blocks.shape}")
```

---

## 13. dynamic_scaled_fp8_quant

## 支持的产品型号

- Metax C500/C550

## 接口原型

```python
def dynamic_scaled_fp8_quant(
    out: torch.Tensor,
    input: torch.Tensor,
    scale: torch.Tensor
) -> None
```

## 功能描述

dynamic_scaled_fp8_quant算子实现动态缩放FP8量化。与静态量化不同，该算子根据输入数据的实际分布动态计算缩放因子，提供更好的量化精度。

- 动态缩放计算：
  $$
  s = \frac{\max(|x|)}{q_{\max}}
  $$

  其中：
  - $\max(|x|)$ 是输入张量的绝对值最大值
  - $q_{\max}$ 是FP8格式的最大量化值

  量化公式：
  $$
  q = \text{clamp}\left(\text{round}\left(\frac{x}{s}\right), q_{\min}, q_{\max}\right)
  $$

  其中：
  - $x \in \mathbb{R}^{*}$ 是输入张量
  - $q \in \mathbb{Z}^{*}$ 是量化后的整数张量
  - $s$ 是动态计算的缩放因子
  - $q_{\min}$ 和 $q_{\max}$ 是FP8格式的最小和最大量化值

  动态缩放的优化目标：
  $$
  s^* = \arg\min_s \sum_{i} |x_i - \text{round}\left(\frac{x_i}{s}\right) \cdot s|
  $$

  近似最优缩放因子：
  $$
  s_{\text{opt}} \approx \frac{\max(|x|)}{q_{\max}} = \frac{\|x\|_{\infty}}{q_{\max}}
  $$

  反量化公式：
  $$
  \hat{x} = q \cdot s
  $$

## 参数说明

- **out** (torch.Tensor, 出参): 输出量化张量，形状与输入相同，数据类型为FP8
- **input** (torch.Tensor, 入参): 输入张量，任意形状，数据类型通常为float16或bfloat16
- **scale** (torch.Tensor, 出参): 动态计算的缩放因子张量

## 返回值

无返回值，量化结果写入输出张量out中，缩放因子写入scale张量中

## 约束与调用

- 所有张量必须位于CUDA设备上
- 支持的输入数据类型：float16, bfloat16, float32
- 输出数据类型：FP8 (e4m3fn 或 e5m2)
- 动态缩放提供更好的量化精度，但计算开销略大

## 调用示例

```python
import torch

# 设置设备
device = "cuda"

# 创建输入张量
input_tensor = torch.randn(512, 256, dtype=torch.float16, device=device)

# 创建输出张量
output_tensor = torch.empty_like(input_tensor, dtype=torch.float8_e4m3fn)
scale_tensor = torch.empty([], dtype=torch.float16, device=device)

# 调用dynamic_scaled_fp8_quant算子
torch.ops._C.dynamic_scaled_fp8_quant(
    out=output_tensor,
    input=input_tensor,
    scale=scale_tensor
)

print("Dynamic Scaled FP8 Quantization completed")
print(f"Input shape: {input_tensor.shape}, dtype: {input_tensor.dtype}")
print(f"Output shape: {output_tensor.shape}, dtype: {output_tensor.dtype}")
print(f"Dynamic scale: {scale_tensor.item()}")
```

---

## 14. apply_repetition_penalties_

## 支持的产品型号

- Metax C500/C550

## 接口原型

```python
def apply_repetition_penalties_(
    logits: torch.Tensor,
    prompt_mask: torch.Tensor,
    output_mask: torch.Tensor,
    repetition_penalties: torch.Tensor
) -> None
```

## 功能描述

apply_repetition_penalties_算子实现对生成logits的重复惩罚机制。该算子用于文本生成过程中，通过对已生成token的logits应用惩罚来减少重复内容，提高生成质量。

- 重复惩罚公式：
  对于每个token $t$ 和每个batch $b$：
  $$
  \text{logits}'_{b,t} = \begin{cases}
  \frac{\text{logits}_{b,t}}{\alpha_b} & \text{if } m_{b,t} = 1 \\
  \text{logits}_{b,t} \cdot \alpha_b & \text{if } m_{b,t} = 0 \\
  \text{logits}_{b,t} & \text{otherwise}
  \end{cases}
  $$

  其中：
  - $\text{logits}_{b,t}$ 是原始logits值
  - $\text{logits}'_{b,t}$ 是惩罚后的logits值
  - $\alpha_b$ 是batch $b$ 的重复惩罚因子
  - $m_{b,t} \in \{0, 1\}$ 是token $t$ 在batch $b$ 中的重复掩码

  重复次数统计：
  $$
  c_{b,t} = \sum_{i=1}^{L_b} \mathbb{I}[w_i = t]
  $$

  其中：
  - $c_{b,t}$ 是token $t$ 在batch $b$ 中的出现次数
  - $L_b$ 是batch $b$ 的序列长度
  - $w_i$ 是第$i$个生成的token
  - $\mathbb{I}[\cdot]$ 是指示函数

  惩罚函数的数学表达：
  $$
  \text{logits}'_{b,t} = \text{logits}_{b,t} \cdot f(c_{b,t}, \alpha_b)
  $$

  其中惩罚函数：
  $$
  f(c, \alpha) = \begin{cases}
  \alpha^{-1} & \text{if } c > 1 \\
  \alpha & \text{if } c = 1 \\
  1 & \text{if } c = 0
  \end{cases}
  $$

## 参数说明

- **logits** (torch.Tensor, 入参/出参): 词汇表logits张量，形状为[batch_size, vocab_size]，会被就地修改
- **prompt_mask** (torch.Tensor, 入参): 提示词掩码，形状与logits相同，标记提示词中的token
- **output_mask** (torch.Tensor, 入参): 输出掩码，形状与logits相同，标记已生成的token
- **repetition_penalties** (torch.Tensor, 入参): 重复惩罚因子，形状为[batch_size]

## 返回值

无返回值，惩罚后的logits直接写入输入张量中

## 约束与调用

- 所有张量必须位于CUDA设备上
- logits、prompt_mask、output_mask的形状必须完全相同
- repetition_penalties的batch维度必须与logits的batch维度匹配
- 惩罚因子通常大于1.0
- 支持的数据类型：float16, bfloat16, float32

## 调用示例

```python
import torch

# 设置设备
device = "cuda"

# 定义参数
batch_size = 4
vocab_size = 50000

# 创建logits张量（模拟模型输出）
logits = torch.randn(batch_size, vocab_size, dtype=torch.float16, device=device)

# 创建掩码（模拟prompt和已生成的token）
prompt_mask = torch.zeros(batch_size, vocab_size, dtype=torch.bool, device=device)
output_mask = torch.zeros(batch_size, vocab_size, dtype=torch.bool, device=device)

# 设置一些token为已生成（示例）
for i in range(batch_size):
    output_mask[i, torch.randint(0, vocab_size, (10,))] = True

# 设置重复惩罚因子
repetition_penalties = torch.tensor([1.2, 1.1, 1.3, 1.15], dtype=torch.float16, device=device)

# 调用apply_repetition_penalties_算子
torch.ops._C.apply_repetition_penalties_(
    logits=logits,
    prompt_mask=prompt_mask,
    output_mask=output_mask,
    repetition_penalties=repetition_penalties
)

print("Repetition penalties applied successfully")
print(f"Logits shape: {logits.shape}")
print(f"Applied penalties: {repetition_penalties.tolist()}")
print(f"Number of penalized tokens per batch: {output_mask.sum(dim=1).tolist()}")
```

---

## 15. batched_rotary_embedding

## 支持的产品型号

- Metax C500/C550

## 接口原型

```python
def batched_rotary_embedding(
    positions: torch.Tensor,
    query: torch.Tensor,
    key: Optional[torch.Tensor],
    head_size: int,
    cos_sin_cache: torch.Tensor,
    is_neox: bool,
    rot_dim: int,
    cos_sin_cache_offsets: torch.Tensor
) -> None
```

## 功能描述

batched_rotary_embedding算子实现批量旋转位置编码，是rotary_embedding的高级版本。该算子支持多批次、多LoRA适配器的高效位置编码计算，特别适用于多租户或个性化推理场景。

主要功能：
- 支持多批次并行处理
- 支持LoRA适配器的不同位置编码
- 优化的批量计算模式
- 灵活的旋转维度控制

## 参数说明

- **positions** (torch.Tensor, 入参): 位置张量，形状为[num_tokens]
- **query** (torch.Tensor, 入参/出参): 查询张量，形状为[num_tokens, num_heads, head_size]，会被就地修改
- **key** (Optional[torch.Tensor], 入参/出参): 键张量，形状为[num_tokens, num_heads, head_size]，可选参数，会被就地修改
- **head_size** (int, 入参): 注意力头的维度大小
- **cos_sin_cache** (torch.Tensor, 入参): 预计算的cos和sin缓存，形状为[total_cache_size, rot_dim]
- **is_neox** (bool, 入参): 布尔标志，True表示使用GPT-NeoX风格
- **rot_dim** (int, 入参): 旋转维度，通常等于head_size或其一部分
- **cos_sin_cache_offsets** (torch.Tensor, 入参): 缓存偏移量，形状为[num_tokens]，用于支持多个LoRA适配器

## 返回值

无返回值，旋转位置编码结果直接写入query和key张量中

## 约束与调用

- 所有张量必须位于CUDA设备上
- rot_dim必须小于等于head_size
- cos_sin_cache必须有足够的大小支持所有偏移量
- positions的值加上偏移量必须在缓存范围内
- 支持的数据类型：float16, bfloat16, float32

## 调用示例

```python
import torch
import math

# 设置设备
device = "cuda"

# 定义参数
num_tokens = 128
num_heads = 32
head_size = 128
max_seq_len = 4096
num_loras = 4

# 创建位置张量和偏移量
positions = torch.randint(0, max_seq_len // num_loras, (num_tokens,), device=device)
cos_sin_cache_offsets = torch.randint(0, max_seq_len, (num_tokens,), device=device)

# 创建查询和键张量
query = torch.randn(num_tokens, num_heads, head_size, dtype=torch.float16, device=device)
key = torch.randn(num_tokens, num_heads, head_size, dtype=torch.float16, device=device)

# 预计算cos和sin缓存（更大的缓存以支持多LoRA）
total_cache_size = max_seq_len * 2
rot_dim = head_size
inv_freq = 1.0 / (10000 ** (torch.arange(0, rot_dim, 2).float() / rot_dim))
t = torch.arange(total_cache_size, device=device).float()
freqs = torch.einsum("i,j->ij", t, inv_freq)
cos_sin_cache = torch.cat([torch.cos(freqs), torch.sin(freqs)], dim=-1)

# 调用batched_rotary_embedding算子
torch.ops._C.batched_rotary_embedding(
    positions=positions,
    query=query,
    key=key,
    head_size=head_size,
    cos_sin_cache=cos_sin_cache,
    is_neox=True,
    rot_dim=rot_dim,
    cos_sin_cache_offsets=cos_sin_cache_offsets
)

print("Batched rotary embedding computation completed")
print(f"Query shape: {query.shape}")
print(f"Key shape: {key.shape}")
print(f"Processed {num_tokens} tokens with cache offsets")
```

---