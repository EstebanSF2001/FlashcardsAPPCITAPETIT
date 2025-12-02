import re

file_path = "src/App.jsx"
with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# 1. Add imports
imports_to_add = """
import StudyView from "./ui/StudyView";
import BankView from "./ui/BankView";
import BinderView from "./ui/BinderView";
import { getCardRarity, getBinderCardColor, chunkCards } from "./utils/cardUtils";
"""
# Insert after last import
last_import_idx = content.rfind("import ")
end_of_last_import = content.find(";", last_import_idx) + 1
content = content[:end_of_last_import] + "\n" + imports_to_add + content[end_of_last_import:]

# 2. Remove function definitions
# Remove getCardRarity
content = re.sub(r"const getCardRarity = \(card\) => \{[\s\S]*?\};", "", content)
# Remove getBinderCardColor
content = re.sub(r"const getBinderCardColor = \(card\) => \{[\s\S]*?\};", "", content)
# Remove chunkCards
content = re.sub(r"const chunkCards = \(cardList, pageSize = 60\) => \{[\s\S]*?\};", "", content)

# 3. Replace Study View
new_study_view = """
        {view === "study" && (
          <StudyView
            isMobile={isMobile}
            currentCard={currentCard}
            currentIndex={currentIndex}
            studyCardsLength={studyCardsLength}
            reactionGifSrc={reactionGifSrc}
            assetBase={assetBase}
            modeContent={modeContent}
            controlsOpen={controlsOpen}
            setControlsOpen={setControlsOpen}
            activeDeckId={activeDeckId}
            setActiveDeckId={setActiveDeckId}
            decks={decks}
            mode={mode}
            setMode={setMode}
            modeOptions={modeOptions}
            studiedToday={studiedToday}
            dueCount={dueCount}
            cards={cards}
            effectiveMode={effectiveMode}
            seenCardIds={seenCardIds}
            cardQualities={cardQualities}
            goToNextCard={goToNextCard}
            getButtonStyle={getButtonStyle}
          />
        )}
"""

new_bank_view = """
        {view === "bank" && (
          <BankView
            isListTarget={isListTarget}
            newDeckName={newDeckName}
            setNewDeckName={setNewDeckName}
            newDeckIsList={newDeckIsList}
            setNewDeckIsList={setNewDeckIsList}
            handleCreateDeck={handleCreateDeck}
            deckError={deckError}
            deckMessage={deckMessage}
            bulkTargetDeckId={bulkTargetDeckId}
            setBulkTargetDeckId={setBulkTargetDeckId}
            decks={decks}
            bulkMergeMode={bulkMergeMode}
            setBulkMergeMode={setBulkMergeMode}
            bulkQuestionsText={bulkQuestionsText}
            setBulkQuestionsText={setBulkQuestionsText}
            handleBulkImport={handleBulkImport}
            bulkError={bulkError}
            bulkMessage={bulkMessage}
            getButtonStyle={getButtonStyle}
          />
        )}
"""

new_binder_view = """
        {view === "binder" && (
          <BinderView
            activeDeck={activeDeck}
            decks={decks}
            activeDeckId={activeDeckId}
            handleSelectBinderDeck={handleSelectBinderDeck}
            handleOpenCreateCardForDeck={handleOpenCreateCardForDeck}
            binderPage={binderPage}
            studiedToday={studiedToday}
            dueCount={dueCount}
            effectiveMode={effectiveMode}
            isMobile={isMobile}
            currentCard={currentCard}
            openBinderPreview={openBinderPreview}
            seenCardIds={seenCardIds}
            cardQualities={cardQualities}
            goToNextCard={goToNextCard}
            setBinderDeckError={setBinderDeckError}
            setBinderDeckMessage={setBinderDeckMessage}
            setShowBinderCreateDeck={setShowBinderCreateDeck}
          />
        )}
"""

start_study = content.find('{view === "study" && (')
start_bank = content.find('{view === "bank" && (')
start_binder = content.find('{view === "binder" && (')

if start_study == -1 or start_bank == -1 or start_binder == -1:
    print("Error: Could not find view blocks")
    exit(1)

# Study block is from start_study to start_bank
# But wait, there might be whitespace between them.
# I should search for the end of the study block.
# The study block ends with `)}` followed by whitespace and then `{view === "bank"`.
# So I can just replace `content[start_study:start_bank]`?
# Yes, if `start_bank` is the exact start of the next block.
# I need to make sure I don't delete any important whitespace or code between them.
# Usually they are adjacent in the render.

# Let's check what's between them.
between_study_bank = content[start_bank-20:start_bank]
print(f"Before bank: {repr(between_study_bank)}")

# Replace Study
content = content[:start_study] + new_study_view + content[start_bank:]

# Recalculate indices because content length changed
start_bank = content.find('{view === "bank" && (')
start_binder = content.find('{view === "binder" && (')

# Replace Bank
content = content[:start_bank] + new_bank_view + content[start_binder:]

# Recalculate indices
start_binder = content.find('{view === "binder" && (')

# Replace Binder
# Binder block goes until... where?
# It ends with `)}`
# I'll look for the closing `</div>` of the board.
# The board div starts at: `<div style={layoutStyles.board}>`
# The binder block is the last child.
# So I can search for the next `</div>` after `start_binder`?
# No, binder has many divs.
# I'll search for the `</div>` that is followed by `</div>` and `);`.
# Or I can use the fact that I know the exact content of the binder block from my previous read?
# No, that's risky.

# I'll search for the string `      </div>` (6 spaces) which closes the board?
# Let's try to find the end by matching braces? No.

# I'll look for the `return (` statement end.
# The return statement ends with `  );`.
# The binder block is inside `layoutStyles.board`.
# So it is followed by `      </div>` (close board)
# then `    </div>` (close appShell)
# then `  );`

# So I can search for `      </div>` after `start_binder`.
# But `BinderView` itself might have `      </div>`.
# However, `BinderView` ends with `)}`.
# So I search for `)}` followed by whitespace and `      </div>`.

end_binder_match = re.search(r"\)\}\s+</div>", content[start_binder:])
if end_binder_match:
    end_binder_rel = end_binder_match.start()
    end_binder = start_binder + end_binder_rel + 2 # include `)}`
    
    # Verify what we are replacing
    print(f"Replacing Binder from {start_binder} to {end_binder}")
    print(f"End of binder block: {repr(content[end_binder-20:end_binder])}")
    
    content = content[:start_binder] + new_binder_view + content[end_binder:]
else:
    print("Error: Could not find end of binder block")
    exit(1)

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)

print("Successfully refactored App.jsx")
