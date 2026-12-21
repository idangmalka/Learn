"""
A small GPT, written from scratch in PyTorch.

The whole model, top to bottom:
    token ids
      -> token embedding + position embedding     (each id becomes a vector of n_embd numbers)
      -> n_layer x Block:
            x = x + Attention(LayerNorm(x))         (tokens look at earlier tokens)
            x = x + MLP(LayerNorm(x))               (each token "thinks" on its own)
      -> LayerNorm
      -> linear layer to vocab_size scores (logits) (a score for every possible next token)
"""
import math
from dataclasses import dataclass

import torch
import torch.nn as nn
import torch.nn.functional as F


@dataclass
class GPTConfig:
    vocab_size: int = 4097   # 4096 BPE tokens + EOT
    block_size: int = 256    # context length: how many previous tokens the model can see
    n_layer: int = 8         # how many Blocks are stacked
    n_head: int = 8          # attention heads per Block
    n_embd: int = 512        # size of each token's vector
    dropout: float = 0.0     # randomly zero some activations during training (helps fine-tuning on small data)


class CausalSelfAttention(nn.Module):
    """Every token builds a weighted average of the tokens before it (and itself).

    Each token makes three vectors:
      query: "what am I looking for?"
      key:   "what do I contain?"
      value: "what will I pass on if you pick me?"
    Score = query . key for every pair, so tokens with matching query/key attend to each other.
    "Causal" = a token may only look backwards. Otherwise it could cheat by reading the answer.
    Several heads do this in parallel, each free to look for a different kind of relationship.
    """

    def __init__(self, cfg):
        super().__init__()
        assert cfg.n_embd % cfg.n_head == 0
        self.n_head = cfg.n_head
        self.qkv = nn.Linear(cfg.n_embd, 3 * cfg.n_embd)   # makes q, k, v in one go
        self.proj = nn.Linear(cfg.n_embd, cfg.n_embd)      # mixes the heads back together
        self.proj.SCALE_INIT = True
        self.dropout = cfg.dropout

    def forward(self, x):
        B, T, C = x.shape                       # batch size, sequence length, n_embd
        q, k, v = self.qkv(x).split(C, dim=2)
        # split each vector into n_head smaller ones: (B, T, C) -> (B, n_head, T, head_size)
        hs = C // self.n_head
        q = q.view(B, T, self.n_head, hs).transpose(1, 2)
        k = k.view(B, T, self.n_head, hs).transpose(1, 2)
        v = v.view(B, T, self.n_head, hs).transpose(1, 2)

        # The attention maths, spelled out (this is exactly what the fused call below computes):
        #   scores = q @ k.transpose(-2, -1) / math.sqrt(hs)          # (B, nh, T, T): every token vs every token
        #   scores = scores.masked_fill(future_mask, float("-inf"))   # no looking ahead
        #   weights = F.softmax(scores, dim=-1)                       # each row sums to 1
        #   y = weights @ v                                           # weighted average of values
        # PyTorch's fused version is the same maths, just much faster and lighter on memory:
        y = F.scaled_dot_product_attention(
            q, k, v, is_causal=True, dropout_p=self.dropout if self.training else 0.0
        )
        y = y.transpose(1, 2).contiguous().view(B, T, C)  # glue the heads back together
        return self.proj(y)


class MLP(nn.Module):
    """A small 2-layer network applied to each token separately: expand 4x, GELU, shrink back."""

    def __init__(self, cfg):
        super().__init__()
        self.fc = nn.Linear(cfg.n_embd, 4 * cfg.n_embd)
        self.proj = nn.Linear(4 * cfg.n_embd, cfg.n_embd)
        self.proj.SCALE_INIT = True
        self.drop = nn.Dropout(cfg.dropout)

    def forward(self, x):
        return self.drop(self.proj(F.gelu(self.fc(x))))


class Block(nn.Module):
    """One transformer block: communicate (attention), then compute (MLP).
    The `x + ...` is the residual connection: each block adds a small update to x instead of
    replacing it, which is what lets deep stacks train at all."""

    def __init__(self, cfg):
        super().__init__()
        self.ln1 = nn.LayerNorm(cfg.n_embd)
        self.attn = CausalSelfAttention(cfg)
        self.ln2 = nn.LayerNorm(cfg.n_embd)
        self.mlp = MLP(cfg)

    def forward(self, x):
        x = x + self.attn(self.ln1(x))
        x = x + self.mlp(self.ln2(x))
        return x


class GPT(nn.Module):
    def __init__(self, cfg):
        super().__init__()
        self.cfg = cfg
        self.tok_emb = nn.Embedding(cfg.vocab_size, cfg.n_embd)  # token id -> vector
        self.pos_emb = nn.Embedding(cfg.block_size, cfg.n_embd)  # position 0..255 -> vector
        self.drop = nn.Dropout(cfg.dropout)
        self.blocks = nn.ModuleList([Block(cfg) for _ in range(cfg.n_layer)])
        self.ln_f = nn.LayerNorm(cfg.n_embd)
        self.head = nn.Linear(cfg.n_embd, cfg.vocab_size, bias=False)
        self.head.weight = self.tok_emb.weight  # weight tying: same table to read and write tokens
        self.apply(self._init_weights)

    def _init_weights(self, m):
        # Small random starting weights. Layers that write into the residual stream are scaled
        # down further so the sum over many blocks doesn't blow up (GPT-2's trick).
        if isinstance(m, nn.Linear):
            std = 0.02
            if getattr(m, "SCALE_INIT", False):
                std *= (2 * self.cfg.n_layer) ** -0.5
            nn.init.normal_(m.weight, mean=0.0, std=std)
            if m.bias is not None:
                nn.init.zeros_(m.bias)
        elif isinstance(m, nn.Embedding):
            nn.init.normal_(m.weight, mean=0.0, std=0.02)

    def num_params(self):
        return sum(p.numel() for p in self.parameters()) - self.pos_emb.weight.numel()

    def forward(self, idx, targets=None):
        B, T = idx.shape
        assert T <= self.cfg.block_size, f"sequence of {T} is longer than block_size {self.cfg.block_size}"
        pos = torch.arange(T, device=idx.device)
        x = self.drop(self.tok_emb(idx) + self.pos_emb(pos))
        for block in self.blocks:
            x = block(x)
        logits = self.head(self.ln_f(x))  # (B, T, vocab_size): a score for every next token, at every position
        loss = None
        if targets is not None:
            # cross-entropy = average of -log(probability the model gave the real next token)
            loss = F.cross_entropy(logits.view(-1, logits.size(-1)).float(), targets.view(-1))
        return logits, loss

    @torch.no_grad()
    def generate(self, idx, max_new_tokens, temperature=0.8, top_k=50, stop_token=None):
        """The generation loop: predict -> sample -> append -> repeat."""
        for _ in range(max_new_tokens):
            ctx = idx[:, -self.cfg.block_size:]             # only the last block_size tokens fit
            logits, _ = self(ctx)
            logits = logits[:, -1, :].float() / temperature  # scores for the next token only
            if top_k:
                kth = torch.topk(logits, top_k).values[:, [-1]]
                logits[logits < kth] = float("-inf")        # never pick outside the top k
            probs = F.softmax(logits, dim=-1)
            nxt = torch.multinomial(probs, num_samples=1)
            idx = torch.cat([idx, nxt], dim=1)
            if stop_token is not None and nxt.item() == stop_token:
                break
        return idx
