# Controlled student pilot

The private pilot uses the existing class-code preview and individual learner sign-ins. Invitations cover a named group and assignments the teacher has checked on the devices pupils will use. A class code opens the preview. It gives each pupil access to the course after they sign in. The wider public release needs a separate approval.

## Stage and verify the candidate

1. Record the candidate commit, migration files, curriculum version and CI run. Use the commit tested by CI and record any differences in the deployed artifact. Keep access closed while staging is being prepared.
2. On isolated staging, verify the mounted database and separate encrypted recovery copies. Agree with the operator how much progress can be lost and how long recovery can take. Follow the [restore rehearsal](STUDENT_RELEASE.md#6-recovering-a-damaged-database) with synthetic learners, including a deletion after the snapshot.
3. Set verified HTTPS, cookie and proxy settings, and test the class code and its revocation. Read and approve the rendered privacy notice using the operator's confirmed lawful basis, retention and hosting details. Test family contact verification and password reset with synthetic learners.
4. Ask the teacher to solve a sample from the assignments and unseen variants, giving both deliberately wrong and correct answers. Check the feedback and first-attempt scores. On physical small and wide iPhones, repeat key journeys in Safari and the installed app, including rotation, keyboard, interrupted sound, offline return and a shared-browser account change. Record model, OS and build.
5. Check sustained starts and unrelated saves on the staging configuration before assigning mocks. Record concurrency, sample count, response times and any server errors. Keep readiness messaging disabled for the pilot.
6. Obtain the operator's approval before merging or deploying. For an approved release use the manual [Railway workflow](../development/RAILWAY.md), then verify the exact deployed SHA, health endpoint, authenticated access and local recovery settings before invitations.

## Pause and restore

Pause invitations and revoke affected class codes immediately for wrong-learner data, incorrect marking in assigned work, stranded attempts, barriers to core controls or failed recovery checks. Confirm revocation from a device with an existing class session. If the problem calls for a write stop, stop serving the app and operator writes. Keep the failed build and database file set available for diagnosis.

Record the last good SHA and compare migrations with the first failed attempt. Use a forward correction when the database has migrated and the earlier code cannot read that schema safely. For a database restore, verify a compatible code and data pair on isolated storage with the latest erasure ledger. Re-authorise a recovered copy before opening it to families. Document changes that may need repeating and how long the service was paused.

## Student instructions

1. Open the private link your teacher gave you and enter the class code. Read the [privacy notice](/privacy) with a parent or carer.
2. Use a nickname. If the teacher asks you to save your progress, have your parent or carer help you create your own account. On a shared device, check the profile name before you start an assignment.
3. Open **Learn** and choose the lesson your teacher assigned. Read the explanation, try the questions and use a hint if you get stuck. If you lose your connection, reconnect and check whether your last answer was saved before moving on.
4. When you finish on a shared device, open **Settings** and sign out. If you are a guest, save to an account first to keep access to your work. The option to remove the class code also closes the private preview on that device.
5. If you cannot sign in, or an answer or control seems wrong, tell your teacher the lesson and what happened. Keep passwords and class codes private.
