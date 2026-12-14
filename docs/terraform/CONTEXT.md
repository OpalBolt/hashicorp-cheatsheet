# Terraform

The domain language of the Terraform half of the cheatsheet. Scope: configuration language first (blocks), Associate-level understanding, version-gated features marked.

## Language

### Configuration

**Block**:
A top-level unit of HCL configuration — one of `terraform`, `provider`, `variable`, `locals`, `resource`, `data`, `output`, `module`. The first Terraform page covers exactly these eight.
_Avoid_: Block type (the type is a property of the block, not the thing itself)

**Meta-argument**:
An argument that modifies how a block behaves rather than describing the thing it declares (`count`, `for_each`, `depends_on`, `lifecycle`). Deliberately out of scope for the first page.
_Avoid_: Modifier, wrapper
