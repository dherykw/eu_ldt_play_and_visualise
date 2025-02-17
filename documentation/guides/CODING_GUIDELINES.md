# EU LDT Play & Visualise Coding Guidelines

## Goals

Following this style guide should:

* Make it easier to read and begin understanding unfamiliar code.
* Make code easier to maintain.
* Reduce simple programmer errors.
* Reduce cognitive load while coding.
* Keep discussions on diffs focused on the code's logic rather than its style.

Note that brevity is not a primary goal. Code should be made more concise only if other good code qualities (such as readability, simplicity, and clarity) remain equal or are improved.

## Guidelines

1. For governance, we follow the "[Standard for Public Code](https://standard.publiccode.net/)", since we are an open source project funded and maintained by European public organizations.
   - Put the codebase in the open
   - Boundle policies with the source code
   - Make the codebase reusable and portable
   - Wwelcome contributors and make it easy for them to contribute
   - Maintain version control of the project
   - Review the contributions
   - Document the codebase, includung the project objectives and decisions
   - Use plain English for the source code, include it as one of the languages for documentation
   - Use open standards 
   - Use continuous integration
   - Make the codebase findeable
   - Use a coherent style for the codebase and the documentation
   - Document codebase maturity

2. For code style, we follow the "[Airbnb's JavaScript Style Guide](https://github.com/airbnb/javascript?tab=readme-ov-file)" (including the [React](https://github.com/airbnb/javascript/blob/master/react), [CSS-in-JavaScript](https://github.com/airbnb/javascript/blob/master/css-in-javascript), and [CSS & Sass](https://github.com/airbnb/css) when applicable) or the "[PEP 8 – Style Guide for Python Code](https://peps.python.org/pep-0008/#introduction)". 
   - Enforced with the linter configurations of each deployable.

3. For repository branching model, we use "[Git with Short-Lived Feature Branches](https://trunkbaseddevelopment.com/short-lived-feature-branches/)".
    - Any branch should only last a couple of days before it gets merged and deleted.
    - Any branch developer count should stay at one (or two if pair-programming).

4. For DevOps culture, we build CI/CD pipelines that:
   - Integrate our changes to the codebase often in accordance with "[Continuous Integration](https://www.martinfowler.com/articles/continuousIntegration.html)" practices.
   - Are ready to release at any time in accordance with "[Continuous Delivery](https://martinfowler.com/bliki/ContinuousDelivery.html)" practices.
   - Have infrastructure reproducibility in accordance with "[Infrastructure as Code](https://martinfowler.com/bliki/InfrastructureAsCode.html)" practices.

5. For code reviews, we follow the "[Google's Engineering Practices](https://google.github.io/eng-practices/)".

   **Change author**
   - Write a good PR title:
     - Short summary of what is being done.
     - Complete sentence, written as though it was an order.
   - Write a good PR description:
     - What change is being made? This should summarize the major changes such that readers have a sense of what is being changed without needing to read the entire code.
     - Why are these changes being made? What contexts did you have as an author when making this change? Were there decisions you made that aren’t reflected in the source code? etc.
   - Create small PRs that tackle one self-contained change:
     - Reviewed more quickly.
     - Reviewed more thoroughly. 
     - Less likely to introduce bugs. 
     - Less wasted work if they are rejected.
     - Easier to merge.
     - Easier to design well.
     - Less blocking on reviews.
     - Simpler to roll back.
   - Don’t break the build.

   **Rewiewer**
   - Optimize for the speed at which a team of developers can produce a product together:
     - If you are in the middle of a focused task, such as writing code, don’t interrupt yourself to do a code review.
     - If you are not in the middle of a focused task, you should do a code review shortly after it comes in.
     - One business day is the maximum time it should take to respond to a code review request (i.e., first thing the next morning).
     - A code review should get multiple rounds of review (if needed) within a single day.
   - Review every line of code you’ve been asked to review, look at the context, make sure you’re improving code health, and compliment developers on good things that they do.
   - When writing comments:
     - Be kind.
     - Explain your reasoning.
     - Balance giving explicit directions with just pointing out problems and letting the developer decide.
     - Encourage developers to simplify code or add code comments instead of just explaining the complexity to you.
     - Label the comment severity:
       - ***Blocker*** - This is a mayor thing. Must be fixed for the PR to be approved.
       - ***Nitpick*** - This is a minor thing. Technically you should do it, but it won’t hugely impact things.
       - ***Optional/Consider*** - I think this may be a good idea, but it’s not strictly required.
       - ***FYI*** - I don’t expect you to do this in this PR, but you may find this interesting to think about for the future.
   - Make sure that:
      - The code is well-designed.
      - The functionality is good for the users of the code.
      - Any UI changes are sensible and look good.
      - Any parallel programming is done safely.
      - The code isn’t more complex than it needs to be.
      - The developer isn’t implementing things they might need in the future but don’t know they need now.
      - Code has appropriate tests.
      - Tests are well-designed.
      - The developer used clear names for everything.
      - Comments are clear and useful, and mostly explain why instead of what.
      - Code is appropriately documented.
      - The code conforms to our style guides.
    - LGTM with comments:
      - The reviewer is confident that the developer will appropriately address all the reviewer’s remaining comments.
      - The comments don’t have to be addressed by the developer.
      - The suggestions are minor, e.g. sort imports, fix a nearby typo, apply a suggested fix, remove an unused dep, etc.

6. For testing automation, we follow the advice of "[Microservices testing](https://martinfowler.com/articles/microservice-testing/)", "[Practical test pyramid](https://martinfowler.com/articles/practical-test-pyramid.html)", and "[Shift testing left with unit tests](https://learn.microsoft.com/en-us/devops/develop/shift-left-make-testing-fast-reliable)".
   - Developers are in charge of L0/L1 automated tests (build time) - Unit and integration.
   - QAs are in charge of the L2/L3 automated tests (test environment) - Acceptance, contract, and performance.

7. For architecture, we splited the **EU LDT Toolbox** into independent and complementary tools that:
   - Can be homogeneusly experienced through the **EU LDT Integrated Environment** with the usage of "[Micro-frontends](https://martinfowler.com/articles/micro-frontends.html)".
   - Can be further splited in "[Microservices](https://martinfowler.com/articles/microservices.html)" acording to their complexity and needs, using the "[Microservice architecture patterns](https://microservices.io/)"; with each newly developed microservice following the "[Explicit Architecture](https://herbertograca.com/2017/11/16/explicit-architecture-01-ddd-hexagonal-onion-clean-cqrs-how-i-put-it-all-together/)".

8. For documentation, we use:
   - Templates and guidelines from the [The Documentation Compendium](https://github.com/race2infinity/The-Documentation-Compendium) for the common documentation files of the repository (`README.md`, `CHANGELOG.md`, `CODE_OF_CONDUCT.md`, `documentation\guides\CODEBASE_STRUCTURE.md`, `documentation\guides\CODING_GUIDELINES.md`, `CONTRIBUTING.md`, and `CONTRIBUTORS.md`).
   - [Architecture decision record (ADR)](https://github.com/joelparkerhenderson/architecture-decision-record) for the documentation of the achitecture decisions made, found at `documentation\architecture\*.md`.
   - [OpenAPI](https://www.openapis.org/) for the documentation of the different tool's APIs.

## Quality and security assurance process

### Before a PR

At the start of development:
- Create a new brach from main for the new feature following the name convention

During development:
- Add code for the new feature 
- Automate the required tests for the new feature 
- Write the required documentation for the new feature 

As often as needed:
- Run the package manager detection of deprecated dependences
- Run the linter
- Run the automated tests locally
- Run Axe to ensure that the new UI code is accessible (WCAG 2.2 - AA level)
- Run TruffleHog to ensure that you are not commiting any sensitive information

For each finished task:
- Update the CHANGELOG
- Use Conventional Commits format when creating the commit

### During a PR

Once the pull request is created:
1. Pass the automated quality and security gates:
   - Fix any issue found by the dependency inspection (deprecated and vulnearabilities)
   - Fix any issue found by the container inspection (image vulnearabilities)
   - Fix any issue found by the linter
   - Fix any issue found by the unit tests
   - Fix any issue found by the integration tests
   - Fix any issue found by Axe (WCAG 2.2 - AA level)
   - Fix any issue found by SonarQube (code smells, bugs, code duplication, vulnerabilities)
   - Fix any issue found by Snyk (dependences' IPR and vulnerabilities)
   - Fix any issue found by TruffleHog (sensitive information)
2. Pass the peer review:
   - Resolve all the rewiews' comments
   - Get at least 1 approval of a reviewer

### After a PR

Once the new code is merged into main:
1. Check that the new code deployed in the automated testing environment (integration):
   - Fix any issue found by the automated acceptance tests
   - Fix any issue found by the automated contract tests
   - Fix any issue found by the automated performance tests (if required)
   - Fix any issue found by the MIMs testbed (if applicable)
2. Get feedback for new code deployed in the manual testing environment (staging):
   - Fix any issue found by the QAs during the exploratory quality testing
   - Fix any issue found by the QAs during the security testing
   - Fix any issue found by the QAs during the manual usability and accessibility review
   - Fix any issue found by the QAs during the manual documentation review
   - Fix any issue found by the QAs during the manual acceptance review

### Before a version release

1. Create a new brach from main for release following the name convention
2. Run the pre-release checklist and fix any issue found
3. Update the CHANGELOG moving the unreleased items to the new release
4. Merge the release branch into main (tagging the merge commit with the release version)