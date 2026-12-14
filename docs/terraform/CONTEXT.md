# Terraform

The domain language of the Terraform half of the cheatsheet. Scope: configuration language first (blocks), Associate-level understanding, documented against current stable Terraform; older versions may differ.

## Language

### Configuration

**Block**:
A top-level unit of HCL configuration — one of `terraform`, `provider`, `variable`, `locals`, `resource`, `data`, `output`, `module`. The first Terraform page covers exactly these eight.
_Avoid_: Block type (the type is a property of the block, not the thing itself)

**Argument**:
A `name = expression` line in a block body. The name identifies the setting, and the expression supplies its value. Labels before the body identify the thing; arguments configure it.
_Avoid_: Attribute (an attribute is a value a resource or data source returns and other blocks read by reference — a setting you write in a body is an argument)

**Provider configuration**:
The settings a `provider` block supplies for one provider in one module — its region, endpoint or credentials. An _alias_ names an additional configuration of the same provider, so one provider can serve two regions or accounts.
_Avoid_: Provider block (that is the syntax, not the thing configured)

**Input variable**:
A `variable` block: a value the caller supplies to a module, read inside it as `var.<name>`. The module's inputs; everything else is derived with locals or produced as output.
_Avoid_: Parameter (say input variable, or the variable's name)

**Local value**:
A name defined in a `locals` block for an expression derived inside one module, read as `local.<name>`. Not supplied by the caller, and not visible outside the module.
_Avoid_: Temporary variable, computed variable

**Output**:
An `output` block: a value a module exposes to its caller. A parent reads a child module's output as `module.<label>.<output>`. In the root module, Terraform prints outputs after apply. `terraform output`, HCP Terraform, and remote-state readers use them.
_Avoid_: Return value, export

**Resource**:
A `resource` block: one piece of infrastructure a provider creates, updates, and destroys for this module. Terraform owns its lifecycle and records it in state under its resource address.
_Avoid_: Object, entity

**Resource address**:
The `<type>.<name>` pair that identifies one resource, such as `aws_instance.example`. Other blocks read its attributes through the address. Renaming the `<name>` part changes the address.
_Avoid_: Name alone, provider ID (that is an attribute the provider assigns, not the address)

**Data source**:
A `data` block: a read-only query a provider runs against existing infrastructure. It fetches attributes for other blocks to consume. Terraform creates nothing and owns nothing.
_Avoid_: Read-only resource, lookup

**Module**:
A `module` block: a call to another configuration as a unit. The child module's input variables become the block's arguments. Its outputs become the block's results, read as `module.<label>.<output>`. The child runs in its own scope. This is composition, not inclusion.
_Avoid_: Inclusion

**Root module**:
The module in the directory where you run `terraform init` and `terraform apply`. It holds the `terraform` block and the provider configurations other modules rely on. Nothing calls it.
_Avoid_: Main module, top-level module

**Child module**:
A module called by a `module` block in a parent module. It receives inputs through its `variable` blocks. It hands back values through its `output` blocks. It keeps its own scope and state entries.
_Avoid_: Submodule, included directory

**Meta-argument**:
An argument that modifies how a block behaves rather than describing the thing it declares (`count`, `for_each`, `depends_on`, `lifecycle`). Deliberately out of scope for the first page.
_Avoid_: Modifier, wrapper
