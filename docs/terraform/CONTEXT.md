# Terraform

The domain language of the Terraform half of the cheatsheet. Scope: configuration language first (blocks), Associate-level understanding, version-gated features marked.

## Language

### Configuration

**Block**:
A top-level unit of HCL configuration — one of `terraform`, `provider`, `variable`, `locals`, `resource`, `data`, `output`, `module`. The first Terraform page covers exactly these eight.
_Avoid_: Block type (the type is a property of the block, not the thing itself)

**Provider configuration**:
The settings a `provider` block supplies for one provider in one module — its region, endpoint or credentials. An _alias_ names an additional configuration of the same provider, so one provider can serve two regions or accounts.
_Avoid_: Provider block (that is the syntax, not the thing configured)

**Input variable**:
A `variable` block: a value the caller supplies to a module, read inside it as `var.<name>`. The module's inputs; everything else is derived with locals or produced as output.
_Avoid_: Parameter (say input variable, or the variable's name)

**Local value**:
A name defined in a `locals` block for an expression derived inside one module, read as `local.<name>`. Not supplied by the caller, and not visible outside the module.
_Avoid_: Temporary variable, computed variable

**Meta-argument**:
An argument that modifies how a block behaves rather than describing the thing it declares (`count`, `for_each`, `depends_on`, `lifecycle`). Deliberately out of scope for the first page.
_Avoid_: Modifier, wrapper
