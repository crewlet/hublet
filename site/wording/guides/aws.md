# AWS

Each agent has its own **IAM role** in your [AWS](https://aws.amazon.com) account, at the level you choose, and signs in for 15 minutes at a time. CloudTrail shows which agent made each call. An agent uses the `aws` CLI, which you install in its sandbox (where it runs commands), and AWS's own MCP server, which gives it more tools. With these it can read your infrastructure and, if its level allows, change it.

**No access key is stored.** Crewlet creates a certificate authority for this connection, and your account trusts it through IAM Roles Anywhere. The authority's key never leaves Crewlet, and one CloudFormation stack defines what its certificates give access to.

**Nobody has tried this version with a real account yet.** So far, we've only tested it against AWS documentation. If something works differently for you, please [let us know](https://github.com/crewlet/integrations/issues).

## Connect

You need an administrator of the AWS account your agents will work in.

1. Enter a **Short name**, such as your company's, and choose the **Home Region**. The setup script then appears below.
2. To [see what the account runs in Atlas](#your-account-in-atlas), turn on **Show more in Atlas** first.
3. Sign in to the account and open [CloudShell](https://console.aws.amazon.com/cloudshell/home) in the home Region.
4. Copy the script with its **Copy** button, paste it into CloudShell and press Enter. It writes the stack's template to a file, creates the stack, and prints the stack's output as its last line.
5. Paste that line into **Stack output** and click **Test**.

If the script says **Failed to create/update the stack**, look at the stack's **Events** in CloudFormation to see why. If the stack is left in `ROLLBACK_COMPLETE`, delete it before you run the script again. If you ran the script in the wrong account, delete the stack `crewlet-<short name>` there. That removes everything it created.

**Run the script again** whenever it changes: after an update of this integration that says so, or when you change the Regions, the short name or the Atlas setting. It brings the stack up to date. Then paste the last line again.

### What the stack creates

| | Its name | What it's for |
|---|---|---|
| Trust anchor | `crewlet-<name>` | Trusts this connection's certificates |
| Provisioner | `crewlet-<name>-provisioner` | Creates and changes the agents' roles, only inside the boundary. It can't become any of them |
| Broker | `crewlet-<name>-broker` | Becomes one agent's role at a time, and does nothing else |
| Boundary | `crewlet-<name>-seat-boundary` | The most that any agent can ever do |
| Levels | `crewlet-<name>-level-read`, `-operate`, `-administer`, `-iam-read` | What each level allows |
| Atlas role | `crewlet-<name>-atlas` | Lists what the account runs, if you turned that on |

The stack's roles are under the path `/crewlet/<name>/`, and the agents' roles are under `/crewlet/<name>/seat/`. Each one is tagged `crewlet:managed-by` and `crewlet:company`, and the ones in the stack also `crewlet:stack-version`.

**Test** signs in, compares every policy and role in the stack with what the script creates, and tries each certificate on the roles it shouldn't open. It doesn't change anything. If it says that something was changed, run the script again instead of fixing it by hand. It also tells you how many IAM roles the account has, and warns you when fewer than 20 are left.

## Turn on an agent

Choose its level. Crewlet does everything else.

| Level | What it can do | What it can't do |
|---|---|---|
| Read | Read EC2, networks, load balancers, Auto Scaling, ECS, EKS, RDS, Route 53 and CloudFront; metrics and CloudWatch Logs; the names of buckets and objects; the inventory and parameter names of Systems Manager; CloudTrail; and descriptions of what's in ECR, ACM and KMS | Read an object, a database item, a parameter's value or a secret. List Lambda functions, because AWS includes their environment variables in the answer |
| Operate | Everything in Read, plus start, stop, restart and scale what exists; invoke functions; snapshot databases; read, write and delete S3 objects; clear CloudFront's cache; change alarms and dashboards; read plain parameters | Create key pairs, or change user data, passwords, policies, DNS, security groups or code |
| Administer | Everything in Operate, plus full control of those services | What no agent can do |

**No agent can do any of this**, whatever its level: change IAM or pass a role, become another role or create another credential, read a secret's value, manage KMS keys, access billing, the organization or the account's settings, give access to an EKS cluster, stop CloudTrail, or work outside your Regions. The boundary blocks it.

- **The Read level can read CloudWatch Logs**, an instance's user data and a task definition's environment. Keep secrets out of all three.
- **Some things Administer leaves behind keep working after its session ends**: key pairs, user data, database users, bucket and key policies, function URLs, open security groups and shared snapshots. Check for them when you take the level away.
- **An agent can only use a workload's role if you've tagged the workload.** A workload is an instance, a task or a function. When an agent opens a shell or runs a command on an instance, runs or enters a task, or gives a function new code, that runs with the workload's role, not the agent's. Administer can only do this on resources you've tagged `crewlet:agent-access` = `administer`, and no agent can add that tag.
- **Let agents read IAM** lets every agent read the account's users, roles and policies. It's off unless you turn it on.

Later on:

- **You choose another level.** Crewlet attaches and detaches policies on the same role. AWS takes about 2 minutes to apply that.
- **You turn the agent off.** Crewlet first attaches AWS's `AWSDenyAll`, which stops the agent within about 2 minutes, and then detaches the rest. The role stays, so CloudTrail keeps showing its name. If you turn the agent back on, it has the same role.
- **You remove the agent.** The role is deleted, which ends its sessions right away.
- **Someone changes the role in IAM.** Crewlet detaches any AWS policy you didn't give the agent in Crewlet. It isn't allowed to touch a policy of your own, an inline policy or a different trust policy. The agent's row on the **Agents** tab names it and tells you what to do.
- **Someone removes the role's boundary in IAM.** Then nothing limits what the role can do. Crewlet can't change the role either, because its own role only works inside the boundary. The agent keeps working with that role until you turn the agent off. After that, the agent can't sign in anymore, and its last session ends within 15 minutes. The agent's row tells you what to do: set the role's permissions boundary to `crewlet-<name>-seat-boundary` again, or delete the role.
- **You disconnect AWS.** The agents' roles are deleted. The stack is yours: delete `crewlet-<name>` in CloudFormation.

An account has 1,000 IAM roles unless you ask for more, and each agent uses one. A role can have 10 policies. An agent at Administer with **Let agents read IAM** uses four of them.

### Extra permissions

You can also give an agent one of AWS's own policies on top of its level, for a limited time or for good. For example, give it `AmazonSQSFullAccess` for four hours. When AWS refuses something, an agent can ask you for the policy it's missing.

**The boundary applies to these too.** A policy does nothing for a service that isn't in any level, for something no agent can do, or in another Region.

**You can never give an agent** `AdministratorAccess` or `PowerUserAccess`, a policy for IAM, IAM Identity Center, the organization, the account, billing, Secrets Manager, KMS or CloudTrail, or one that's meant for an AWS service itself.

## What an agent can do

The agent's sandbox already uses the profile `crewlet`, so a command doesn't need an option: `aws ec2 describe-instances`. The CLI gets the next session by itself before the last one ends. AWS's MCP server is there too and uses the same role. It works in the home Region unless the agent names another one. AWS doesn't run it in GovCloud.

The sandbox needs version 2 of the AWS CLI. Install it with a setup step:

```yaml
providers:
  sandbox:
    setup:
      - name: aws
        files:
          .profile: |
            export PATH="$HOME/.local/bin:$PATH"
        commands:
          - |
            set -eu
            cd "$(mktemp -d)"
            curl -fsSL --retry 5 -o aws.zip "https://awscli.amazonaws.com/awscli-exe-linux-$(uname -m).zip"
            unzip -q aws.zip
            ./aws/install --install-dir "$HOME/.local/aws-cli" --bin-dir "$HOME/.local/bin"
```

| If you see | Do this |
|---|---|
| `AccessDenied`, `AccessDeniedException` or `UnauthorizedOperation` | Choose a higher level for the agent, or give it the policy. If the message mentions a permissions boundary, no agent can do it |
| `explicit deny in a service control policy` | One of your organization's policies blocks it. Only the organization's administrator can change that |
| `Unable to locate credentials` | The command uses another profile. Leave out `--profile` |
| `aws: command not found` | Add the setup step above |

## Your account in Atlas

Atlas is Crewlet's map of your systems, and it always shows the account. If you turn on **Show more in Atlas** and run the script again, it also lists what the account runs, in every Region that's turned on. A separate role reads this, and these listings are all it can do:

| AWS's name for it | What Atlas shows |
|---|---|
| `iam:ListAccountAliases` | The account's alias, as its name |
| `ec2:DescribeRegions`, `ec2:DescribeInstances` | Each instance as a server: its name, Region and addresses |
| `rds:DescribeDBInstances` | Each database: its name, Region, engine, version and port |
| `elasticloadbalancing:DescribeLoadBalancers` | Each application, network and gateway load balancer as a server: its name and Region |
| `sqs:ListQueues` | Each queue: its name and Region |
| `s3:ListAllMyBuckets` | Each bucket: its name and Region |
| `route53:ListHostedZones`, `route53:ListResourceRecordSets` | Each public DNS zone, and where its A, AAAA and CNAME records and its aliases point |

`Name` is the only tag it reads. It doesn't read a database's address or users, private zones or other types of records. Classic Load Balancers and Lambda functions aren't listed.

If one of your organization's policies closes a Region or a service to the role, Atlas keeps what it already had from there and shows the rest. To undo all this, turn off **Show more in Atlas** and run the script once more, which deletes the role.

## Links to AWS

Crewlet's assistant, **Ask Crewlet**, can take you straight to the console, IAM, your CloudFormation stacks, CloudShell and your IAM quotas.

## What it can't do

- **No events.** An alarm doesn't trigger an agent. An agent reads CloudWatch when you ask it to.
- **One account.** To use another account, connect AWS again under another name.
- **One list of Regions**, for all agents.
