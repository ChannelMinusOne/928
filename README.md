# This picture is an AI

![928 squares on a dark ground, 136 of them lit](ai.png)

Every square is one weight of a small transformer. There are 928, and that's all of them. Dark squares are zero, the other 136 have one of 42 colors, one for each different number: yellow to red above zero, turquoise to violet below.

The network can do one thing: it finds the shortest way through a maze.

**https://channelminusone.github.io/928/** reads the weights from the picture and runs them in your browser. Put out a square and see what happens. Drop the picture in after it has been through X, or a screenshot of it, or one that you painted over.

## Whose network it is

Nobody trained it. Claude Opus 5.5 wrote the weights for [LoopedWSP](https://arxiv.org/abs/2612.41432) by Abdelrahman Elsayed, Ahmed Heakl, Abdelrahman Shaker, Salman Khan and Fahad Shahbaz Khan ([code](https://github.com/mbzuai-oryx/LoopedWSP), MIT license, see [LICENSE-LoopedWSP](LICENSE-LoopedWSP)). It is their network `maze_size_1k`: they allowed at most 1,000 weights, it uses 928, and it solved all 1,000 mazes of their test. We changed none of the numbers. The picture, the page and the mazes on it are ours.

## What is in the picture and what isn't

A network is a list of numbers and a recipe for multiplying them. The recipe is in [`net.js`](net.js): one transformer block with three attention heads and nine neurons, run up to 1,415 times on the maze as text. It is the same for any weights you put in.

The page also has the table that says which number each color stands for ([`read.js`](read.js)). It doesn't have the weights: which color sits where is only in `ai.png`.

The squares go row by row, 29 in a row, table after table:

| squares | table | what it has to do with |
|---|---|---|
| 1 to 84 | 7 × 12 | what each sign of the maze means |
| 85 to 120 | 3 × 12 | whether a cell is the first, an odd or an even one |
| 121 to 216 | 12 × 8 | what a cell asks the others |
| 217 to 312 | 12 × 8 | what a cell can be found by |
| 313 to 456 | 12 × 12 | what a cell tells the others |
| 457 to 600 | 12 × 12 | where a cell keeps what it was told |
| 601 to 708 | 12 × 9 | what a neuron listens to |
| 709 to 717 | 1 × 9 | when a neuron fires |
| 718 to 825 | 9 × 12 | what a neuron changes |
| 826 to 837 | 1 × 12 | what every cell gets each round |
| 838 to 921 | 12 × 7 | what gets written in the end |
| 922 to 928 | 1 × 7 | what gets written in the end |

## What it does all that time

For the first 944 rounds every cell finds out where it is, by asking the cell before it. Its place in the row is an angle, 1/31 of a circle per cell, which is why the mazes have to be 30 cells wide. Then the search starts at the exit and takes one step per round, in all directions. When it touches the start, the way back is marked cell by cell. On the page you see all of this as it happens.

`net.js` works out equal questions only once, skips zeros and stops when a round changes nothing. None of that changes an answer of the untouched network: its numbers stay finite. Some of the broken ones run into infinity. Then numpy, which the authors use, makes "not a number" out of infinity times zero, and this code doesn't. That can change how a network fails, not whether it does.

## What it can and can't do without

The untouched picture solved 1,000 of 1,000 mazes from the page's own maker, each by a shortest way.

Then we put out each of the 136 lit squares, one at a time, and gave the network the same 50 mazes every time:

| squares | what happens without one of them |
|---|---|
| 14 | nothing, all 50 answers are right |
| 7 | the way is right in all 50, but the start, the exit or a line break gets written over |
| 2 | right in 42 and 48 of 50 |
| 113 | it never finds the way, 0 of 50 |

How they fail differs. Some networks search the maze and mark nothing, some never start, some mark every corridor, some write over the walls, and without square 89 it jumps over them. All counts are in [`measure/squares.csv`](measure/squares.csv): *right*, *smudged* (the way is right, another sign isn't), *unclean* (it gets through, with marks that don't belong), *lost* (the marks don't lead to the exit), *nothing* (no marks), *scribble* (it wrote over the maze). The answers count as right only if the marks are exactly one shortest way.

![The same maze 136 times, sorted by how it went](136-times.png)

One maze, 136 times, each time with a different lit square out. Yellow is what the network marked, blue is where it searched, red is where it wrote over the maze.

Most trained networks would hardly notice one missing number. This one was written like a program, and nearly every number has a job.

To repeat it: Actions, `squares` (everything) or `broken` (one maze, round by round), or `node measure/squares.js 0 1 50`.

## The same AI in another order

A cell keeps twelve numbers, and it doesn't matter which one comes first. The same goes for the nine neurons and for the columns inside each attention head. Let them trade places, in every table at once, and the picture changes while the network stays the same. There are up to 12! × 9! × 2! × 5! × 6! × 4! × 2! ways to do that, about 1.4 × 10²¹. We tried four of them (`measure/shuffled.js`): more than 210 squares looked different, and all answers were the same on 50 of 50 mazes.

## Files

- `ai.png`: the network
- `read.js`: picture to weights and back, also from screenshots
- `net.js`, `worker.js`: the arithmetic
- `maze.js`: makes the mazes and judges the answers
- `page.js`, `index.html`, `style.css`: the page
- `measure/`: puts out every square, one at a time
- `136-times.png`: what came out for one maze

## Networks in pictures before this one

[ai-pixel](https://github.com/dvelton/ai-pixel) (three weights in a single pixel), [TensorRGBA](https://github.com/255jli/TensorRGBA), [PixelModel](https://huggingface.co/bench-labs/pixelmodel-v1), [Selfie-aware](https://github.com/AyazAI/selfie-aware) (a photo that recognizes drawings, and survives JPEG), [PNG-weights](https://github.com/Xiermp/PNG-weights) (GPT-2 as a gray picture), and in QR codes [QuirkNet](https://github.com/codetiger/QuirkNet), [ai-in-a-qr-code](https://huggingface.co/Redhanuman/ai-in-a-qr-code) and [mnist-qr](https://github.com/123Satyajeet123/mnist-qr).

## License

Our part is MIT, see [LICENSE](LICENSE). The weights are theirs, also MIT, see [LICENSE-LoopedWSP](LICENSE-LoopedWSP).
