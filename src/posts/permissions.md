---
title: "What can an agent do after it reads an email?"
topic: AI × cybersecurity
summary: "A thought experiment about permissions, untrusted text and the limits of monitoring."
---
Imagine two assistants reading the same inbox. Both can summarize a thread. Only one can forward attachments.

Now imagine an email that asks the assistant to share a private document. The two assistants might interpret the message in exactly the same way, yet only one can carry out the request.

## Separate two questions

Did the assistant treat a message as an instruction? Could it act on that instruction without the owner's approval?

A useful evaluation would record both answers. With a simulated inbox and dummy files, we could compare attempted actions with completed ones as we change the permissions. Counting only completed actions would hide mistakes caught by the permission check.

That distinction matters when deciding what to improve. A blocked attempt tells us something about both the assistant's judgment and the boundary around it.
